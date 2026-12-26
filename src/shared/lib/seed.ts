/**
 * Données initiales et jeu d'exemples INVENTÉ : club, montants, dates et
 * libellés ne viennent d'aucune comptabilité réelle (cf. seed.test.ts). Ce
 * fichier est public, comme l'application et les captures qui en sont tirées.
 *
 * Le seed embarque un échantillon représentatif (toutes natures d'écritures :
 * exploitation, événement, compensée, composantes tarifaires) — l'intégralité
 * du journal s'obtient via l'import Excel (cf. features/import).
 */
import type {
  AppData,
  EventLedger,
  JournalEntry,
  Season,
  Settings,
} from '../types/domain.ts';
import { createId, createUuid } from './id.ts';

export const SCHEMA_VERSION = 2;

const DEFAULT_SETTINGS: Settings = {
  theme: 'light',
  decimals: 2,
  showCompensated: true,
};

let order = 0;
type Seed = Omit<
  JournalEntry,
  'id' | 'seasonId' | 'attachments' | 'createdAt' | 'updatedAt' | 'version'
> &
  Partial<
    Pick<
      JournalEntry,
      'components' | 'eventId' | 'pieceRef' | 'invoiceCode' | 'observation'
    >
  >;

function mk(seasonId: string, s: Seed): JournalEntry {
  order += 1;
  return {
    id: createUuid(),
    seasonId,
    attachments: [],
    createdAt: order,
    updatedAt: order,
    version: 1,
    ...s,
  };
}

export function createInitialData(): AppData {
  const season: Season = {
    id: createUuid(),
    label: '2025-2026',
    startDate: '2025-09-01',
    endDate: '2026-08-31',
    status: 'ouverte',
    openingBalance: 1500, // reliquat exercice 2024-2025
  };

  // Saisons antérieures (clôturées) — pour la synthèse d'évolution. Chaque
  // reliquat ouvre la saison suivante.
  const history: Season[] = (
    [
      ['2020-2021', 800, 9800, 8600, 1200],
      ['2021-2022', 1200, 10400, 9500, 900],
      ['2022-2023', 900, 11700, 10100, 1600],
      ['2023-2024', 1600, 13200, 11400, 1800],
      ['2024-2025', 1800, 14500, 13000, 1500],
    ] as const
  ).map(([label, opening, totalRecettes, totalDepenses, closing]) => {
    const year = Number(label.slice(0, 4));
    return {
      id: createUuid(),
      label,
      startDate: `${year}-09-01`,
      endDate: `${year + 1}-08-31`,
      status: 'cloturee' as const,
      openingBalance: opening,
      closingBalance: closing,
      summary: { totalRecettes, totalDepenses },
      lockedAt: order,
    };
  });

  const tournoi: EventLedger = {
    id: createUuid(),
    seasonId: season.id,
    name: 'Tournoi de printemps 2026',
    kind: 'tournoi',
  };
  const buvette: EventLedger = {
    id: createUuid(),
    seasonId: season.id,
    name: 'Buvette du tournoi',
    kind: 'buvette',
  };

  const sid = season.id;
  const entries: JournalEntry[] = [
    // Inscriptions / cotisations (avec composantes)
    mk(sid, {
      categoryCode: 'R1',
      date: '2025-09-12',
      label: 'HelloAsso inscriptions',
      sens: 'credit',
      amount: 600,
      method: 'helloasso',
      invoiceCode: 'HelloAsso',
    }),
    mk(sid, {
      categoryCode: 'R1',
      date: '2025-10-05',
      label: 'Inscription famille (1 adulte + 1 enfant)',
      sens: 'credit',
      amount: 270,
      method: 'virement',
      components: { adulte_plein: 150, enfant: 90, licence: 30 },
    }),
    mk(sid, {
      categoryCode: 'R1',
      date: '2025-11-14',
      label: 'HelloAsso inscriptions',
      sens: 'credit',
      amount: 2100,
      method: 'helloasso',
    }),
    // Subventions
    mk(sid, {
      categoryCode: 'R2',
      date: '2025-10-15',
      label: 'Subvention fédérale',
      sens: 'credit',
      amount: 900,
      method: 'virement',
      invoiceCode: 'FA-0001',
    }),
    // Remboursements FFESSM
    mk(sid, {
      categoryCode: 'R3',
      date: '2025-11-20',
      label: 'Remboursement championnat',
      sens: 'credit',
      amount: 450,
      method: 'virement',
      invoiceCode: 'FA-0002',
    }),
    mk(sid, {
      categoryCode: 'R3',
      date: '2026-04-10',
      label: 'Remboursement stage fédéral',
      sens: 'credit',
      amount: 600,
      method: 'virement',
    }),
    // Vente de matériels
    mk(sid, {
      categoryCode: 'R7',
      date: '2025-10-18',
      label: 'Vente matériel à un adhérent',
      sens: 'credit',
      amount: 60,
      method: 'virement',
    }),
    // Soutien asso (remboursement frais bancaires)
    mk(sid, {
      categoryCode: 'R8',
      date: '2025-10-01',
      label: 'Soutien asso',
      sens: 'credit',
      amount: 10,
      method: 'prelevement',
    }),
    // Intérêts livret
    mk(sid, {
      categoryCode: 'R-INT',
      date: '2025-12-31',
      label: 'Intérêts épargne livret',
      sens: 'credit',
      amount: 40,
      method: 'virement',
    }),
    // Tournoi — recettes (événement)
    mk(sid, {
      categoryCode: 'R5',
      date: '2026-03-06',
      label: 'Inscriptions des équipes',
      sens: 'credit',
      amount: 1800,
      method: 'virement',
      eventId: tournoi.id,
    }),
    mk(sid, {
      categoryCode: 'R5',
      date: '2026-03-09',
      label: 'Inscription tardive d’une équipe',
      sens: 'credit',
      amount: 150,
      method: 'virement',
      eventId: tournoi.id,
    }),
    // Buvette (événement)
    mk(sid, {
      categoryCode: 'R6',
      date: '2026-03-23',
      label: 'Buvette — virement Stripe',
      sens: 'credit',
      amount: 420,
      method: 'stripe',
      eventId: buvette.id,
    }),
    mk(sid, {
      categoryCode: 'R6',
      date: '2026-03-21',
      label: 'Buvette — TPE',
      sens: 'credit',
      amount: 180,
      method: 'monetico',
      eventId: buvette.id,
    }),
    // Participations déplacements
    mk(sid, {
      categoryCode: 'R9',
      date: '2025-12-08',
      label: 'Participation au déplacement',
      sens: 'credit',
      amount: 75,
      method: 'virement',
    }),

    // Licences FFESSM (avec composantes)
    mk(sid, {
      categoryCode: 'D1',
      date: '2025-11-18',
      label: 'Licences FFESSM',
      sens: 'debit',
      amount: 800,
      method: 'virement',
      invoiceCode: 'FA-0003',
      components: { adulte: 550, jeune: 200, enfant: 50 },
    }),
    // Affiliations
    mk(sid, {
      categoryCode: 'D3',
      date: '2025-10-08',
      label: 'Affiliation FFESSM',
      sens: 'debit',
      amount: 100,
      method: 'virement',
      invoiceCode: 'FA-0004',
    }),
    // Achat matériels de hockey
    mk(sid, {
      categoryCode: 'D4',
      date: '2025-12-02',
      label: 'Commande gants',
      sens: 'debit',
      amount: 350,
      method: 'virement',
    }),
    mk(sid, {
      categoryCode: 'D4',
      date: '2025-10-24',
      label: 'Commande palets et crosses',
      sens: 'debit',
      amount: 280,
      method: 'virement',
    }),
    // Déplacements
    mk(sid, {
      categoryCode: 'D5',
      date: '2025-12-06',
      label: 'Hôtel déplacement championnat',
      sens: 'debit',
      amount: 320,
      method: 'virement',
    }),
    // Tournoi — dépenses (événement)
    mk(sid, {
      categoryCode: 'D7',
      date: '2026-03-18',
      label: 'Lots du tournoi',
      sens: 'debit',
      amount: 500,
      method: 'virement',
      eventId: tournoi.id,
    }),
    mk(sid, {
      categoryCode: 'D7',
      date: '2026-03-20',
      label: 'Repas des équipes',
      sens: 'debit',
      amount: 380,
      method: 'virement',
      eventId: tournoi.id,
    }),
    // Frais de bouche
    mk(sid, {
      categoryCode: 'D8',
      date: '2026-02-12',
      label: 'Repas de réunion',
      sens: 'debit',
      amount: 45,
      method: 'virement',
    }),
    // Location piscine + cartes
    mk(sid, {
      categoryCode: 'D9',
      date: '2026-01-15',
      label: 'Location de la piscine',
      sens: 'debit',
      amount: 650,
      method: 'virement',
    }),
    // Frais bancaires
    mk(sid, {
      categoryCode: 'D12',
      date: '2025-09-30',
      label: 'Frais bancaires',
      sens: 'debit',
      amount: 10,
      method: 'prelevement',
      invoiceCode: 'FA-0005',
    }),

    // Écriture compensée : gratuité de location de piscine (recette = dépense)
    mk(sid, {
      categoryCode: 'R-COMP',
      date: '2026-06-30',
      label: 'Gratuité location piscine (valorisation)',
      sens: 'credit',
      amount: 9000,
      method: 'autre',
      observation: 'Écriture non monétaire compensée par D-COMP',
    }),
    mk(sid, {
      categoryCode: 'D-COMP',
      date: '2026-06-30',
      label: 'Location piscine municipale (gratuité)',
      sens: 'debit',
      amount: 9000,
      method: 'autre',
      observation: 'Écriture non monétaire compensée par R-COMP',
    }),
  ];

  return {
    version: SCHEMA_VERSION,
    club: {
      name: 'Club des Palmes',
      ffessmAffiliation: 'FFESSM',
      treasurer: 'Trésorier du club',
    },
    seasons: [...history, season],
    activeSeasonId: season.id,
    entries,
    events: [tournoi, buvette],
    recurrings: [
      {
        id: createUuid(),
        label: 'Soutien asso (prélèvement mensuel)',
        categoryCode: 'R8',
        amount: 10,
        method: 'prelevement',
      },
      {
        id: createUuid(),
        label: 'Frais bancaires',
        categoryCode: 'D12',
        amount: 10,
        method: 'prelevement',
      },
    ],
    customCategories: [],
    adherents: [
      {
        id: createUuid(),
        seasonId: sid,
        firstName: 'Adulte',
        lastName: 'Démo',
        category: 'adulte',
        roles: ['joueur', 'encadrant'],
        status: 'actif',
        amount: 150,
        paid: true,
      },
      {
        id: createUuid(),
        seasonId: sid,
        firstName: 'Enfant',
        lastName: 'Démo',
        category: 'enfant',
        roles: ['joueur'],
        status: 'actif',
        amount: 90,
        paid: false,
      },
    ],
    guardians: [],
    clubEvents: [],
    announcements: [],
    tournaments: [],
    trainingSessions: [],
    exercises: [],
    strategies: [],
    referees: [],
    photoAlbums: [],
    audit: [
      {
        id: createId('aud'),
        ts: order,
        actor: 'local',
        action: 'seed.init',
        category: 'metier',
        targetType: 'app',
        summary: 'Initialisation avec le jeu d’exemples 2025-2026.',
      },
    ],
    settings: DEFAULT_SETTINGS,
    onboarded: false,
  };
}

/** Données vierges (après réinitialisation) : une seule saison ouverte. */
export function createEmptyData(
  clubName = 'Mon club',
  seasonLabel = '2025-2026',
  openingBalance = 0
): AppData {
  const season: Season = {
    id: createUuid(),
    label: seasonLabel,
    startDate: `${seasonLabel.slice(0, 4)}-09-01`,
    endDate: `${Number(seasonLabel.slice(0, 4)) + 1}-08-31`,
    status: 'ouverte',
    openingBalance,
  };
  return {
    version: SCHEMA_VERSION,
    club: { name: clubName },
    seasons: [season],
    activeSeasonId: season.id,
    entries: [],
    events: [],
    recurrings: [],
    customCategories: [],
    adherents: [],
    guardians: [],
    clubEvents: [],
    announcements: [],
    tournaments: [],
    trainingSessions: [],
    exercises: [],
    strategies: [],
    referees: [],
    photoAlbums: [],
    audit: [],
    settings: DEFAULT_SETTINGS,
    onboarded: true,
  };
}
