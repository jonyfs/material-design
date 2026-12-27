import type {BookState} from '../state';

interface BookModel {
  isOnList(book: Pick<BookState, 'phase' | 'onWaitlist'>): boolean;
}
declare const bookModel: BookModel;
export default bookModel;
