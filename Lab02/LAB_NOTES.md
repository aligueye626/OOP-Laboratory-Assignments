# Lab 2 — Encapsulation in Practice

## Part 0 — Starting Point

- Copied the completed `Course` implementation from `Lab01/course.ts` into `Lab02/course.ts` without modifying `Lab01/course.ts`.
- Verified with Node.js `v25.9.0` (`node Lab02/course.ts`) that all Lab 1 behaviors still worked as expected:
  - Both `oop` and `databases` initialized with capacity `30`.
  - Enrolling `"Awa"` and `"Mamadou"` into `oop` and `"Fatou"` into `databases` produced `[ 'Awa', 'Mamadou' ]` and `[ 'Fatou' ]`.
  - Duplicate enrollment (`oop.enroll("Awa")`) returned `false`.
  - Enrolling after `oop.closeRegistration()` (`oop.enroll("Ousmane")`) returned `false`.
  - Withdrawing `"Mamadou"` returned `true` on the first call and `false` on the second call.

---

## Part 1 — Three Bypass Attempts

Before marking fields `private`, the three bypass attempts were tested at the bottom of `Lab02/course.ts`:

```typescript
oop.capacity = -100;                    // attempt 1
oop.enrolledStudents.push("Intruder");  // attempt 2 — bypasses every rule in enroll()
oop.registrationOpen = true;            // attempt 3 — re-opens a course that was closed
```

### Prediction 1
- **Expected prediction:**
  - Attempt 1 (`oop.capacity = -100`): Will run and succeed, setting `capacity` to an invalid negative number because `capacity` is publicly writable.
  - Attempt 2 (`oop.enrolledStudents.push("Intruder")`): Will run and succeed, appending `"Intruder"` directly to the roster and bypassing closed registration, capacity, and duplicate checks.
  - Attempt 3 (`oop.registrationOpen = true`): Will run and succeed, re-opening a course that had already been closed via `closeRegistration()`.
- **Observed result:** Running `node Lab02/course.ts` exited with code `0` and printed `-100 [ 'Awa', 'Intruder' ] true`. All three bypass attempts ran without any error and directly corrupted the object's state, showing that having rules in methods does not protect state while fields remain publicly accessible.

---

## Part 2 — Closing the Door

All three fields in `Course` were marked `private`:
- `private capacity = 30;`
- `private enrolledStudents: string[] = [];`
- `private registrationOpen = true;`

### Question 1
**Exact TypeScript compiler error message for the first bypass (`oop.capacity = -100;`):**

Running `tsc --noEmit --target ES2022 Lab02/course.ts` (TypeScript `7.0.2`) produced:

```text
Lab02/course.ts(54,5): error TS2341: Property 'capacity' is private and only accessible within class 'Course'.
```

The other two bypass lines produced matching `TS2341` errors:

```text
Lab02/course.ts(55,5): error TS2341: Property 'enrolledStudents' is private and only accessible within class 'Course'.
Lab02/course.ts(56,5): error TS2341: Property 'registrationOpen' is private and only accessible within class 'Course'.
```

The diagnostic tells us the exact file, line, column, error code (`TS2341`), property name, and reason: private fields can only be accessed inside the declaring class (`Course`).

---

## Part 3 — Running Versus Checking

With the three bypass lines temporarily left in `Lab02/course.ts` alongside the `private` modifiers, two separate commands were executed:
1. `node Lab02/course.ts`
2. `tsc --noEmit --target ES2022 Lab02/course.ts`

### Prediction 2
- **Expected prediction:** `node Lab02/course.ts` will still execute without error and all three bypass attempts will still succeed at runtime, because Node.js runs TypeScript by stripping type syntax rather than enforcing TypeScript's `private` access checks. Meanwhile, `tsc --noEmit --target ES2022 Lab02/course.ts` will reject the file with `TS2341` errors.
- **Observed result:**
  - `node Lab02/course.ts` exited with code `0` and printed `-100 [ 'Awa', 'Intruder' ] true` — all three bypass attempts succeeded at runtime.
  - `tsc --noEmit --target ES2022 Lab02/course.ts` exited with code `1` and reported `TS2341` errors on every external access to `capacity`, `enrolledStudents`, and `registrationOpen`.

### Question 2
**The program runs, and the attempts succeed — even though the editor marks those exact lines as errors. Explain why, using two facts from Lecture 2: what does `node` do with type annotations, and at what moment is `private` enforced?**

1. **What `node` does:** Node.js executes TypeScript by stripping type annotations and TypeScript-only keywords (such as `private`) without running the TypeScript type checker, so at runtime the properties behave like ordinary JavaScript object properties.
2. **When `private` is enforced:** TypeScript's `private` modifier is a **compile-time** guarantee enforced only during type checking (by `tsc` or the editor's TypeScript language service), not at runtime by Node.js. Therefore, running code with `node` does not stop violations that the type checker has flagged—checking and running are two separate steps.

After confirming this behavior, all three bypass lines were removed from `Lab02/course.ts`.

---

## Part 4 — A Window Into the Object

Added the read-only query method `getEnrollmentCount(): number` to `Course`, updated the print statements to use `getEnrollmentCount()`, kept all three fields `private`, and verified zero compiler errors with `tsc --noEmit --target ES2022 Lab02/course.ts`.

### Question 3
**Why is `getEnrollmentCount()` acceptable, while a `getEnrolledStudents()` returning the array would quietly re-enable bypass attempt 2?**

`getEnrollmentCount()` returns a primitive `number` (a copy of the current count), which lets outside code inspect useful summary information without giving it any way to alter `Course`'s internal state. By contrast, a `getEnrolledStudents()` method that returns the internal `string[]` array exposes a direct reference to the mutable array stored inside the object; any caller could then write `oop.getEnrolledStudents().push("Intruder")` or `.splice(...)` and silently bypass capacity, duplicate, and closed-registration rules just like bypass attempt 2.

---

## Part 5 — Refactor an "Ask" Caller (Tell, Don't Ask)

Original "Ask" registration-page code:

```typescript
if (
  course.getRegistrationOpen() &&
  course.getEnrolledCount() < course.getCapacity() &&
  !course.getStudents().includes(student)
) {
  course.getStudents().push(student);
}
```

### Question 4
**Which invariants can this caller silently break today? Why will the situation worsen as rules are added (prerequisites, registration holds, deadlines)?**

- **Invariants that can be broken today:** Because the caller has direct access to `course.getStudents()` and makes the enrollment decision itself, it can skip any check and silently violate **capacity limits** (overfilling past capacity), **duplicate prevention** (pushing the same student twice), and **registration closure** (pushing into a closed course), or even corrupt the roster via `splice`/`pop`. Every other caller that duplicates this `if` statement risks forgetting one of the checks.
- **Why it worsens as rules are added:** When new business rules are introduced—such as prerequisites, financial/academic registration holds, or add/drop deadlines—every caller that "asks" for data and decides on its own must be found and updated consistently (another shotgun change). Missing even one caller silently breaks the new rules across the system.

### Refactored "Tell" Version

Replaced the multi-getter block with:

```typescript
course.enroll(student);
```

None of the four getters (`getRegistrationOpen`, `getEnrolledCount`, `getCapacity`, `getStudents`) are needed on `Course`. The `Course` instance owns all enrollment rules and state transitions; callers simply tell `course` to enroll a student. Verified in `Lab02/course.ts` that `course.enroll(student)` compiles cleanly with `tsc` and updates `databases`'s enrollment count from `1` to `2`.

---

## Part 6 — A New Domain: The Library (`book.ts`)

### Five Design Questions

1. **The invariant:** A book cannot be borrowed while it is already borrowed, and a book cannot be returned (`giveBack`) if it is not currently borrowed. Its state must transition strictly between available (`false`) and borrowed (`true`) through valid operations.
2. **The responsibility:** The `Book` object itself is responsible for deciding whether it can be borrowed or returned; outside callers simply call `borrow()` or `giveBack()` and inspect the boolean result.
3. **The state:** A `Book` owns its `title: string` and its borrowing status `borrowed: boolean` (initially `false`). Both fields must be `private` so external code cannot overwrite the title or directly flip `borrowed` to bypass borrowing rules.
4. **The behaviour:**
   - `borrow(): boolean`: Checks `if (this.borrowed) return false;`; otherwise sets `this.borrowed = true` and returns `true`.
   - `giveBack(): boolean`: Checks `if (!this.borrowed) return false;`; otherwise sets `this.borrowed = false` and returns `true`. For a book that is not currently borrowed, `giveBack()` returns `false` and leaves the state unchanged.
5. **The window:** A read-only boolean query `isBorrowed(): boolean` returning `this.borrowed`. Like `getEnrollmentCount(): number`, it returns a primitive value so outside code can check whether the book is currently borrowed without gaining write access to internal state.

### Prediction 3

Test sequence in `Lab02/book.ts`:

```typescript
const book = new Book("Clean Code");
console.log(book.borrow());
console.log(book.borrow());
console.log(book.giveBack());
console.log(book.giveBack());
```

- **Expected prediction:**
  1. `true` — the book starts available, so the first `borrow()` succeeds.
  2. `false` — the book is already borrowed, so the second `borrow()` is rejected.
  3. `true` — the book is currently borrowed, so `giveBack()` succeeds.
  4. `false` — the book is now available again, so the second `giveBack()` is rejected.
- **Observed result:** Running `node Lab02/book.ts` printed:
  ```text
  true
  false
  true
  false
  ```
  The observed output matched the prediction exactly.

### Question 5
**Bypass attempt on `Book` and exact compiler error:**

Adding `book.borrowed = true;` outside the `Book` class and running `tsc --noEmit --target ES2022 Lab02/book.ts` produced:

```text
Lab02/book.ts(36,6): error TS2341: Property 'borrowed' is private and only accessible within class 'Book'.
```

After capturing this diagnostic, the invalid line `book.borrowed = true;` was removed from `Lab02/book.ts`.

---

## Checkpoint Verification Summary

- **Checkpoint 0:** `Lab02/course.ts` copied from `Lab01/course.ts` and verified with Node.js `v25.9.0`.
- **Part 1–3 Experiments:** Confirmed all three bypasses succeeded before and after `private` when executed via `node`, while `tsc --noEmit --target ES2022` rejected every private access with `TS2341`. Removed all temporary bypass lines afterward.
- **Checkpoint 4:** Added `getEnrollmentCount(): number`, removed direct field access, and confirmed zero TypeScript errors.
- **Checkpoint 5:** Verified `course.enroll(student)` works without exposing the four getters from the "Ask" caller.
- **Checkpoint 6:** Implemented `Lab02/book.ts`, confirmed `true / false / true / false` runtime output, verified `TS2341` on `book.borrowed = true;`, removed the bypass, and confirmed `tsc --noEmit --target ES2022 Lab02/course.ts Lab02/book.ts` passes with zero errors.

---

## Final Observations

| Experience | Concept |
| --- | --- |
| Three bypasses succeeded before `private` | Behaviour without protection |
| Marking fields `private` produced `TS2341` errors | Encapsulation |
| `node` still ran the bypasses while `tsc` flagged them | Checking and running are different steps |
| Exposing `getEnrollmentCount()` / `isBorrowed()` instead of mutable internals | The acceptable read-only query |
| Replacing four getters with `course.enroll(student)` | Tell, Don't Ask |
| Designing `Book` from invariant to private fields | Applying encapsulation to a new domain |
