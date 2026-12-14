export const MONO_PROFILES = [
  {
    id: 'snow',
    label: 'Nieve',
    bg: '#f8fafc',
    fg: '#090d0c',
    ring: '#ffffff',
    svg: '<polygon points="12,2 14.9,8.6 22,9.3 16.6,14 18.2,21 12,17.3 5.8,21 7.4,14 2,9.3 9.1,8.6"/>'
  },
  {
    id: 'silver',
    label: 'Plata',
    bg: '#cbd5e1',
    fg: '#090d0c',
    ring: '#e2e8f0',
    svg: '<path d="M3 17h18l-1.5-9-4.5 4-3-6-3 6-4.5-4L3 17zm1 2h16v2H4v-2z"/>'
  },
  {
    id: 'ash',
    label: 'Ceniza',
    bg: '#94a3b8',
    fg: '#090d0c',
    ring: '#cbd5e1',
    svg: '<polygon points="12,2 21,12 12,22 3,12"/>'
  },
  {
    id: 'steel',
    label: 'Acero',
    bg: '#64748b',
    fg: '#f8fafc',
    ring: '#94a3b8',
    svg: '<path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z"/>'
  },
  {
    id: 'graphite',
    label: 'Grafito',
    bg: '#475569',
    fg: '#f8fafc',
    ring: '#94a3b8',
    svg: '<polygon points="12,2 20.6,7 20.6,17 12,22 3.4,17 3.4,7"/>'
  },
  {
    id: 'charcoal',
    label: 'Carbón',
    bg: '#334155',
    fg: '#f8fafc',
    ring: '#64748b',
    svg: '<polygon points="13,2 4,14 11,14 10,22 20,10 13,10"/>'
  },
  {
    id: 'onyx',
    label: 'Ónix',
    bg: '#1e293b',
    fg: '#f8fafc',
    ring: '#cbd5e1',
    svg: '<path d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26 5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z"/>'
  },
  {
    id: 'obsidian',
    label: 'Obsidiana',
    bg: '#090d0c',
    fg: '#f8fafc',
    ring: '#f8fafc',
    svg: '<path d="M11 2h2v5.17l3.66-3.66 1.41 1.41L14.41 8.58 19.58 13.75l-1.41 1.41L13 10v12h-2V10l-5.17 5.16-1.41-1.41 5.17-5.17-3.66-3.66 1.41-1.41L11 7.17V2z"/>'
  }
];

export function getMonoProfile(id) {
  return MONO_PROFILES.find(p => p.id === id) || MONO_PROFILES[0];
}

export function renderAvatarBadge(id, size = 26) {
  const p = getMonoProfile(id);
  return `
    <span class="mono-avatar" title="Perfil monocromático: ${p.label}" style="width:${size}px;height:${size}px;background:${p.bg};color:${p.fg};border-color:${p.ring};">
      <svg viewBox="0 0 24 24" width="${Math.round(size * 0.58)}" height="${Math.round(size * 0.58)}" fill="currentColor">
        ${p.svg}
      </svg>
    </span>
  `;
}