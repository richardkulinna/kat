import type {DocumentRow} from './contract';
interface Deck {
  deck: {title: string}; deckRevision: unknown; savedRevision: unknown;
}
export function present(decks: Map<string,Deck>, selected: string, getEdit: (id: string, d: Deck) => unknown): DocumentRow[] {
  return Array.from(decks, ([id, entry]) => {
    const pending = getEdit(id, entry);
    return {id, title: entry.deck.title, dirty: entry.deckRevision !== entry.savedRevision || !!pending,
      pending: !!pending, revision: pending ? JSON.stringify(pending) : entry.deckRevision, active: id === selected};
  });
}
