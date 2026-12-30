import type {BookState, ClientState, OfferUndo} from '../state';

interface BookModel {
  isOnList(book: Pick<BookState, 'phase' | 'waitlistEntryId'>, waitlist: ReadonlyArray<{id: string}>): boolean;
  isFulfilledBy(book: Pick<BookState, 'phase' | 'waitlistEntryId'>, entryId: string): boolean;
  undoOffer(state: Pick<ClientState, 'mine' | 'waitlist' | 'book'>, undo: OfferUndo): Partial<ClientState>;
}
declare const bookModel: BookModel;
export default bookModel;
