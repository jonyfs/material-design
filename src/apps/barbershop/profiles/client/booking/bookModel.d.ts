import type {BookState} from '../state';

interface BookModel {
  isOnList(book: Pick<BookState, 'phase' | 'waitlistEntryId'>, waitlist: ReadonlyArray<{id: string}>): boolean;
}
declare const bookModel: BookModel;
export default bookModel;
