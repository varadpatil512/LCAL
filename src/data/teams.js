/**
 * teams.js — Participating LCAL national teams in sheet order.
 *
 * To add a team:
 * 1. Drop its 4:3 SVG flag file into public/flags/<flagCode>.svg (lowercase ISO code).
 * 2. Append { id, name, code, flagCode, aliases } to TEAMS below.
 */

export const TEAMS = [
  {
    id: 'australia',
    name: 'Australia',
    code: 'AUS',
    flagCode: 'au',
    aliases: ['Team Australia'],
  },
  {
    id: 'pakistan',
    name: 'Pakistan',
    code: 'PAK',
    flagCode: 'pk',
    aliases: ['Team Pakistan'],
  },
  {
    id: 'papua-new-guinea',
    name: 'Papua New Guinea',
    code: 'PNG',
    flagCode: 'pg',
    aliases: ['PNG'],
  },
  {
    id: 'kazakhstan',
    name: 'Kazakhstan',
    code: 'KAZ',
    flagCode: 'kz',
    aliases: ['Team Kazakhstan'],
  },
  {
    id: 'india',
    name: 'India',
    code: 'IND',
    flagCode: 'in',
    aliases: ['Team India'],
  },
  {
    id: 'iraq',
    name: 'Iraq',
    code: 'IRQ',
    flagCode: 'iq',
    aliases: ['Team Iraq'],
  },
  {
    id: 'china',
    name: 'China',
    code: 'CHN',
    flagCode: 'cn',
    aliases: ['Team China', 'Team China 中国队'],
  },
  {
    id: 'uzbekistan',
    name: 'Uzbekistan',
    code: 'UZB',
    flagCode: 'uz',
    aliases: ['Uzchesss'],
  },
  {
    id: 'syria',
    name: 'Syria',
    code: 'SYR',
    flagCode: 'sy',
    aliases: ['Team Syria'],
  },
  {
    id: 'new-zealand',
    name: 'New Zealand',
    code: 'NZ',
    flagCode: 'nz',
    aliases: ['Team New Zealand'],
  },
];

/**
 * Match a spreadsheet team name/code/alias case-insensitively (whitespace-trimmed).
 * Returns the matching team object or null.
 */
export function findTeam(nameFromSheet) {
  if (typeof nameFromSheet !== 'string') return null;
  const query = nameFromSheet.trim().toLowerCase();
  if (!query) return null;

  return (
    TEAMS.find((team) => {
      if (team.name.trim().toLowerCase() === query) return true;
      if (team.code.trim().toLowerCase() === query) return true;
      return (team.aliases || []).some((alias) => alias.trim().toLowerCase() === query);
    }) || null
  );
}
