import type { LineageId, LineageInfo } from "./types";

export const lineages: Record<LineageId, LineageInfo> = {
  debian: {
    id: "debian",
    label: "Debian",
    blurb: "From the same family tree as Debian and Ubuntu — steady roots, huge community, and a lot of cousins who all argue politely at holidays.",
  },
  fedora: {
    id: "fedora",
    label: "Fedora",
    blurb: "Red Hat’s open-source wing. Polished, forward-looking, and always beta-testing tomorrow so enterprise can wear it next year.",
  },
  arch: {
    id: "arch",
    label: "Arch",
    blurb: "DIY royalty. You roll your own castle; the wiki is the sacred text. Rolling releases, minimal hand-holding, maximum opinions.",
  },
  independent: {
    id: "independent",
    label: "Independent",
    blurb: "No major upstream dynasty — built their own house rules. Often brilliant, sometimes eccentric, always a conversation starter.",
  },
  suse: {
    id: "suse",
    label: "SUSE",
    blurb: "German engineering energy. openSUSE carries the SUSE lineage — organized, capable, and weirdly good at making bureaucracy feel cozy.",
  },
};

export const lineageFor = (id: LineageId) => lineages[id];