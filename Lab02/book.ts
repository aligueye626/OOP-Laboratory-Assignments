class Book {
  private title: string;
  private borrowed = false;

  constructor(title: string) {
    this.title = title;
  }

  borrow(): boolean {
    if (this.borrowed) {
      return false;
    }
    this.borrowed = true;
    return true;
  }

  giveBack(): boolean {
    if (!this.borrowed) {
      return false;
    }
    this.borrowed = false;
    return true;
  }

  isBorrowed(): boolean {
    return this.borrowed;
  }
}

const book = new Book("Clean Code");
console.log(book.borrow());
console.log(book.borrow());
console.log(book.giveBack());
console.log(book.giveBack());
