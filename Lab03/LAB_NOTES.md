# Lab 3 — Inheritance in Practice

## Part 1 — Feel the Duplication (`students.ts`)

Implemented `Student` and created `GraduateStudent` by copying `Student`, adding `private advisor: string`, changing the credit limit to `12`, and appending `, advisor: ${this.advisor}` to `describe()`. Added the whole-number credit rule using `Number.isInteger(amount)`.

- **Observed Checkpoint 1 + 1.1 output (`node Lab03/students.ts`):**
  ```text
  true true false
  Awa (S-001): 18 credits
  Fatou (G-001): 9 credits, advisor: Dr. Diop
  false false
  ```

### Question 1
**How many places did you edit? How many would it be if DAUST also had exchange students and doctoral students, each in their own copied class?**

The whole-number rule had to be edited in **2** places (`Student.addCredits` and `GraduateStudent.addCredits`). If DAUST also had `ExchangeStudent` and `DoctoralStudent` as separate copied classes, the same rule would have to be edited in **4** places—one per copied class—increasing the risk of missing a class or introducing inconsistencies as more student types are added.

---

## Part 2 — Refactor With `extends` (`students.ts`)

Replaced the copied `GraduateStudent` class with `class GraduateStudent extends Student` containing only `private advisor: string` and `constructor(name, id, advisor)` calling `super(name, id)`.

### Prediction 1
- **Expected prediction:** Because `GraduateStudent` now inherits `Student`'s `addCredits()` (limit `21`) and `describe()` (without advisor), `fatou.addCredits(6)` will succeed (`9 + 6 = 15 <= 21`), so the first three lines will print:
  ```text
  true true true
  Awa (S-001): 18 credits
  Fatou (G-001): 15 credits
  ```
- **Observed result:** Running `node Lab03/students.ts` printed:
  ```text
  true true true
  Awa (S-001): 18 credits
  Fatou (G-001): 15 credits
  false false
  ```

### 2.1 Experiment — The Order of Construction

Temporarily placed `this.advisor = advisor;` before `super(name, id);` in `GraduateStudent`'s constructor.

#### Question 2
**Exact TypeScript compiler error (`tsc --noEmit --target ES2022 Lab03/students.ts`):**

```text
Lab03/students.ts(28,5): error TS17009: 'super' must be called before accessing 'this' in the constructor of a derived class.
```

#### Prediction 2
- **Expected prediction:** Unlike `private` access violations in Lab 2, running `node Lab03/students.ts` will **not** succeed; Node.js will crash at runtime with a `ReferenceError` because JavaScript itself forbids accessing `this` before `super()` in a derived class constructor.
- **Observed result:** Running `node Lab03/students.ts` exited with code `1` and threw:
  ```text
  ReferenceError: Must call super constructor in derived class before accessing 'this' or returning from derived constructor
      at new GraduateStudent (C:\Users\aly\Desktop\OOP-Laboratory-Assignments\Lab03\students.ts:28:5)
  ```

#### Question 3
**Why must the base part of the object exist before `this` is used?**

In JavaScript and TypeScript, calling `super(...)` creates and initializes the underlying base `Student` instance that `this` points to. Before `super()` finishes, the `this` object does not yet exist in memory and its inherited fields are uninitialized, so trying to read or assign properties on `this` is invalid and rejected at runtime by JavaScript with a `ReferenceError`.

Constructor order was then restored (`super(name, id);` before `this.advisor = advisor;`).

### 2.2 Experiment — Private Stays Private

Temporarily added a `describe()` method in `GraduateStudent` referencing `this.name`.

#### Question 4
**Exact TypeScript compiler error (`tsc --noEmit --target ES2022 Lab03/students.ts`):**

```text
Lab03/students.ts(33,20): error TS2341: Property 'name' is private and only accessible within class 'Student'.
```

**Why can `GraduateStudent` not use `this.name` even though every `GraduateStudent` contains a `name`?**

Because `private` enforces encapsulation even across an inheritance hierarchy: only code inside the declaring class (`Student`) can access `private` fields directly. This prevents subclasses from coupling tightly to the parent's internal representation or accidentally violating the parent's invariants.

The invalid `describe()` method was deleted without changing `name` to `protected`.

---

## Part 3 — Override Only What Differs (`students.ts`)

### 3.1 Extend the Description

Implemented `override describe(): string` in `GraduateStudent` delegating to `super.describe()` and appending `, advisor: ${this.advisor}`.

### 3.2 Experiment — Why `override` Matters

Temporarily renamed `override describe()` to `override describ()`.

#### Question 5
**Exact TypeScript compiler error (`tsc --noEmit --target ES2022 Lab03/students.ts`):**

```text
Lab03/students.ts(32,12): error TS4117: This member cannot have an 'override' modifier because it is not declared in the base class 'Student'. Did you mean 'describe'?
```

The compiler explicitly suggests `'describe'` (`Did you mean 'describe'?`).

#### Prediction 3
After removing the `override` keyword while keeping the typo `describ()`:
- **Expected prediction:** There will be no compiler error because `describ()` is treated as a brand-new method on `GraduateStudent`. Calling `fatou.describe()` will fall back to `Student.describe()` and print `Fatou (G-001): 15 credits` without her advisor.
- **Observed result:** `tsc --noEmit --target ES2022 Lab03/students.ts` exited with code `0` (no errors), and `node Lab03/students.ts` printed `Fatou (G-001): 15 credits` for `fatou.describe()`, silently ignoring `describ()`.

#### Question 6
**In one sentence: what does the `override` keyword protect you from?**

The `override` keyword protects you from silently defining a brand-new, unused method (due to a spelling mistake or a renamed/removed parent method) when your intention was to replace a method declared in the parent class.

Restored `override describe(): string`.

### 3.3 Specialise the Credit Limit

Added `protected getCreditLimit(): number` returning `21` in `Student`, updated `addCredits()` to check `this.credits + amount > this.getCreditLimit()`, and added `protected override getCreditLimit(): number` returning `12` in `GraduateStudent`.

#### Prediction 4
- **Expected prediction:** The first line will revert to `true true false` (Fatou's `addCredits(6)` is rejected because `9 + 6 = 15 > 12`), and the last line (before the Part 3.4 loop) will show `false false` because both `Student` and `GraduateStudent` inherit the whole-number check in `addCredits()`.
- **Observed result:** Running `node Lab03/students.ts` printed:
  ```text
  true true false
  Awa (S-001): 18 credits
  Fatou (G-001): 9 credits, advisor: Dr. Diop
  false false
  ```

#### Question 7
**`addCredits()` is written only in `Student`. When `fatou.addCredits(6)` runs, which version of `getCreditLimit()` is called, and why?**

`GraduateStudent.getCreditLimit()` (returning `12`) is called. Even though `addCredits()` is defined in `Student`, `this` refers to the actual runtime object (`fatou`, an instance of `GraduateStudent`), so dynamic dispatch invokes `GraduateStudent`'s overridden `getCreditLimit()`.

#### Question 8
**How many places now contain the whole-number rule? Compare with Question 1.**

Only **1** place (`Student.addCredits()`) now contains the whole-number rule, compared to **2** places in Question 1 (and it remains **1** place even if exchange and doctoral student subclasses are added later).

### 3.4 One List, Two Kinds of Students

Added:

```typescript
const everyone: Student[] = [awa, fatou];

for (const student of everyone) {
  console.log(student.describe());
}
```

#### Prediction 5
- **Expected prediction:** Yes, Fatou's line will include her advisor (`Fatou (G-001): 9 credits, advisor: Dr. Diop`), because even though the array is typed as `Student[]`, calling `student.describe()` executes the method belonging to each element's actual runtime class.
- **Observed result:** Running `node Lab03/students.ts` printed:
  ```text
  Awa (S-001): 18 credits
  Fatou (G-001): 9 credits, advisor: Dr. Diop
  ```
  This demonstrates **polymorphism**: the loop interacts with every element uniformly through the `Student` type, while each object dispatches to its own `describe()` implementation at runtime.

---

## Part 4 — When Inheritance Goes Wrong (`course.ts`)

Implemented `StudentList` and `Course extends StudentList` with capacity `3` and duplicate prevention in `enroll()`, then added the four inheritance-bypass lines (`oop.add("Awa")`, `oop.add("Intruder")`, `console.log(oop.count())`, `oop.clear()`, `console.log(oop.count())`).

### Prediction 6
- **Expected prediction:** There will be **no** red underlines (no TypeScript errors) because `Course` publicly inherits `add()` and `clear()` from `StudentList`. After the initial 3 enrollments, `oop.add("Awa")` and `oop.add("Intruder")` will push the count to `5`, and `oop.clear()` will reset the count to `0`.
- **Observed result:** `tsc --noEmit --target ES2022 Lab03/course.ts` exited with code `0` (no errors), and `node Lab03/course.ts` printed:
  ```text
  true true true false
  3
  5
  0
  ```

### Question 9
**The course had capacity 3 and no duplicates. Which rules did these four lines break, and why did the compiler not object?**

The four lines broke **duplicate prevention** (`oop.add("Awa")` added `"Awa"` a second time), the **capacity limit of 3** (enrollment grew to `5`), and **roster integrity** (`oop.clear()` wiped out all enrolled students without withdrawal). The compiler did not object because `Course extends StudentList` publicly inherits every public method of `StudentList`—inheritance cannot expose only part of a parent's public interface, so `add()` and `clear()` became valid public methods on `Course`.

### 4.1 Repair It With Composition

Rewrote `Course` to remove `extends StudentList`, hold `private students = new StudentList();`, delegate inside `enroll()`, and expose `getEnrollmentCount(): number`. Temporarily kept `oop.add("Awa")`, `oop.add("Intruder")`, and `oop.clear()`.

#### Question 10
**Exact TypeScript compiler error for `oop.add("Awa")` (`tsc --noEmit --target ES2022 Lab03/course.ts`):**

```text
Lab03/course.ts(39,5): error TS2339: Property 'add' does not exist on type 'Course'.
```

(`oop.clear()` produced the matching error: `Lab03/course.ts(42,5): error TS2339: Property 'clear' does not exist on type 'Course'.`)

#### Prediction 7
- **Expected prediction:** Unlike `private` violations in Lab 2, running `node Lab03/course.ts` will **fail at runtime** with a `TypeError` (`oop.add is not a function`), because `Course` no longer inherits from `StudentList` and genuinely has no `add` method on its prototype or instance.
- **Observed result:** Running `node Lab03/course.ts` printed `true true true false` and `3`, then crashed with exit code `1`:
  ```text
  TypeError: oop.add is not a function
      at Object.<anonymous> (C:\Users\aly\Desktop\OOP-Laboratory-Assignments\Lab03\course.ts:39:5)
  ```

#### Question 11
**Explain why composition protects the course even at runtime.**

A `private` field is only hidden at compile time—after Node.js strips TypeScript syntax, the field still exists on the JavaScript object. With composition, `Course` does not inherit from `StudentList` at all, so `add()` and `clear()` are never placed on `Course`'s prototype chain and simply do not exist on a `Course` instance at runtime. Even if type checking is bypassed, calling `oop.add(...)` fails immediately with a `TypeError`.

After removing the invalid `oop.add(...)` and `oop.clear()` lines, Checkpoint 4 verified with zero `tsc` errors and runtime output:

```text
true true true false
3
```

---

## Part 5 — Keeping the Parent's Promises (`registration.ts`)

### 5.1 A Broken Promise

Implemented `Course`, `AlwaysOpenCourse extends Course` (with an empty `override closeRegistration(): void {}`), and `endRegistrationPeriod(courses: Course[])`.

#### Prediction 8
- **Expected prediction:** `oop.enroll("Late Student")` will print `false` (because `endRegistrationPeriod` closed `oop`), whereas `seminar.enroll("Late Student")` will print `true` (because `AlwaysOpenCourse.closeRegistration()` did nothing and left registration open).
- **Observed result:** Running `node Lab03/registration.ts` printed:
  ```text
  false
  true
  ```

#### Question 12
**`endRegistrationPeriod` is correct for `Course`. Which class is at fault: the function, or `AlwaysOpenCourse`? State the rule that was broken in one sentence.**

`AlwaysOpenCourse` is at fault. It broke **behavioral substitutability (the Liskov Substitution Principle)**: a subclass must honor every behavioral promise made by its parent class, and `Course.closeRegistration()` promises that calling it closes the course to further enrollments.

### 5.2 A Legitimate Specialisation

Implemented `LabCourse extends Course` with `private trainedStudents: string[] = []`, `recordSafetyTraining(student: string): void` (ignoring duplicates), and `override enroll(student: string): boolean` returning `false` for untrained students and delegating trained students to `super.enroll(student)`.

- **Observed Checkpoint 5 output (`node Lab03/registration.ts`):**
  ```text
  false
  true
  false
  true
  false
  ```

#### Question 13
**Why does `LabCourse.enroll()` call `super.enroll()` instead of adding the student to the list itself? Give two reasons.**

1. **Encapsulation:** `enrolledStudents`, `capacity`, and `registrationOpen` are `private` to `Course`, so `LabCourse` cannot directly access or push to `enrolledStudents`.
2. **Preserving parent invariants without duplication:** Delegating to `super.enroll(student)` automatically enforces all of `Course`'s rules—registration closure, duplicate prevention, and capacity limit—so `LabCourse` only adds its safety-training rule without copying or bypassing the parent's logic.

#### Question 14
**`LabCourse` refuses students that `Course` would accept. Why is that not a broken promise, while `AlwaysOpenCourse` is?**

`Course.enroll(student): boolean` already promises callers only that enrollment may either succeed (`true`) or be refused (`false`) if a course requirement is not satisfied; returning `false` when a student lacks safety training stays completely within that existing contract. By contrast, `Course.closeRegistration()` promises a specific postcondition—that registration is closed afterward—and `AlwaysOpenCourse` breaks that promise by silently doing nothing and accepting late enrollments.

---

## Part 6 — Design Evaluation

| Design | Is-a? | Substitutable? | Stable? | Verdict |
| --- | --- | --- | --- | --- |
| `GraduateStudent extends Student` | Yes — a graduate student is a kind of student. | Yes — honors `addCredits()` and `describe()` contracts anywhere a `Student` is expected. | Yes — graduate student status is a stable classification for the student's degree program. | **Valid inheritance** |
| `Course extends StudentList` | No — a course *has* a list of students; it is not a general list. | No — exposes `add()` and `clear()` that violate `Course`'s capacity and duplicate invariants. | N/A — fails the is-a relationship from the start. | **Invalid — use composition** |
| `AlwaysOpenCourse extends Course` | Nominally yes — it is a kind of course. | No — breaks `closeRegistration()`'s promise, causing callers like `endRegistrationPeriod()` to fail. | Yes — the course's always-open policy is stable. | **Invalid — violates substitutability** |
| `LabCourse extends Course` | Yes — a lab course is a kind of course. | Yes — honors `enroll(): boolean` by returning `false` for untrained students and delegating to `super.enroll()`, and preserves `closeRegistration()`. | Yes — a lab course remains a lab course throughout its lifetime. | **Valid inheritance** |

### Question 15
**Mamadou is a student who becomes a teaching assistant for one year. Would `TeachingAssistant extends Student` pass all three tests? Which one fails, and what would you use instead?**

No — `TeachingAssistant extends Student` fails the **stability** test. Being a teaching assistant is a temporary role that Mamadou takes on for one year and later gives up, whereas an object's class is fixed at construction time and cannot change when his TA appointment starts or ends. Instead, I would use **composition**: keep Mamadou as a `Student` instance and model the TA assignment as a separate object (for example, a `TeachingAssistantRole` or `Course` TA assignment that holds a reference to a `Student`) so the role can be attached for one year and removed afterward without recreating or reclassifying the student.

---

## Final Summary

| Experience | Concept |
| --- | --- |
| Editing the whole-number rule in every copied student class | Duplication between classes |
| Refactoring `GraduateStudent extends Student` | Inheritance |
| `TS17009` and `ReferenceError` when accessing `this` before `super()` | The base part must be built first |
| `TS2341` on `this.name` inside `GraduateStudent` | `private` holds across a hierarchy |
| `TS4117` catching `override describ()` while removing `override` failed silently | Compiler-checked overriding |
| Overriding `protected getCreditLimit()` while keeping `addCredits()` in `Student` | Override only what differs |
| `oop.add("Intruder")` and `oop.clear()` succeeding on `Course extends StudentList` | You cannot inherit a little |
| `private students = new StudentList()` causing `TS2339` and runtime `TypeError` | Composition protects even at runtime |
| `AlwaysOpenCourse` ignoring `closeRegistration()` | Broken behavioral promise (substitutability violation) |
| `LabCourse.enroll()` checking safety training then calling `super.enroll()` | Legitimate specialisation preserving parent rules |
