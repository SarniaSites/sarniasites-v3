// Remembers what someone typed (business name, mock-up choices) for this visit only.
const KEY = "sarnia";
export const recall = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; } };
export const keep = (o) => { const v = { ...recall(), ...o }; try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch {} if ("name" in o) document.dispatchEvent(new CustomEvent("name", { detail: o.name })); };
export const forget = () => { try { sessionStorage.removeItem(KEY); } catch {} };
