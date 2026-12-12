# OOP Lab 6 — UML, Part 2: Sequence Diagrams

## Exercise 1

- **(a) Return messages:** Messages **3** (`true`), **5** (`6`), and **7** (`"dropped"`).
- **(b) Required operations and their message numbers:**
  - `Course`:
    - `removeStudent(student)` — message **2**
    - `getCredits()` — message **4**
  - `UndergraduateStudent`:
    - `removeCredits(credits)` (invoked as `removeCredits(6)`) — message **6**
- **(c) What happens if message 3 returns `false`, and how to fix it:**
  - As drawn, the service never checks the result of `removeStudent(student)`. Even if message 3 returns `false` (the student was never enrolled in the course), the service still calls `getCredits()` (message 4), deducts 6 credits from the student via `removeCredits(6)` (message 6), and returns `"dropped"` (message 7), corrupting the student's credit count.
  - Add an **`opt`** fragment guarded by `student was removed` (i.e., message 3 returned `true`) around messages **4, 5, 6, and 7** (so credits are retrieved and deducted, and `"dropped"` is returned, only when the student was actually removed).

---

## Exercise 2

```mermaid
sequenceDiagram
    participant S as service: EnrollmentService
    participant P as printer: Printer
    create participant E as enrollment: Enrollment
    S->>E: new Enrollment(student, course)
    S-)P: printConfirmation(enrollment)
```

- **(a)** The `enrollment` box appears lower than the other two because the `Enrollment` object does not exist at the beginning of the interaction; it is created partway through the sequence when `service` sends `new Enrollment(student, course)`.
- **(b)** In UML, message 2 (an asynchronous message) is drawn with a **solid line** and an **open (stick) arrowhead**.

---

## Exercise 3

```mermaid
sequenceDiagram
    participant S as service: EnrollmentService
    participant C as course: Course
    participant L as lab: LabSession
    S->>C: hasLab()
    C-->>S: has lab?
    opt course has a lab
        S->>L: reserveBench(student)
    end
```

---

## Exercise 4

```mermaid
sequenceDiagram
    actor User
    participant S as service: EnrollmentService
    participant C as course: Course
    participant W as waitlist: Waitlist
    User->>S: enroll(student, course)
    S->>C: hasSeatLeft()
    C-->>S: seat left?
    alt seat is left
        S->>C: addStudent(student)
        S-->>User: "enrolled"
    else no seat left
        S->>W: add(student)
        S-->>User: "waitlisted"
    end
```

---

## Exercise 5

The single `enrollment: Enrollment` lifeline represents the current `Enrollment` instance processed during each iteration of the loop.

```mermaid
sequenceDiagram
    participant T as transcript: Transcript
    participant E as enrollment: Enrollment
    loop for each enrollment of the student
        T->>E: getGrade()
        E-->>T: grade
        T->>E: getCredits()
        E-->>T: credits
    end
```

---

## Exercise 6

```mermaid
sequenceDiagram
    actor User
    participant S as service: EnrollmentService
    participant C as course: Course
    participant St as student: UndergraduateStudent
    User->>S: enroll(student, course)
    S->>C: getPrerequisite()
    C-->>S: prereq
    S->>St: hasPassed(prereq)
    St-->>S: passed?
    break student has not passed prerequisite
        S-->>User: "missing prerequisite"
    end
    S->>C: isOpen()
    C-->>S: open?
```

---

## Exercise 7

```mermaid
sequenceDiagram
    participant G as grades: GradeService
    participant St as student: Student
    participant A as advisor: Advisor
    par notify student
        G-)St: notify(grade)
    and notify advisor
        G-)A: notify(grade)
    end
```

---

## Exercise 8

| Sentence from the requirements | Fragment |
| --- | --- |
| "For each course in the student's list, …" | `loop` |
| "If the student asked for a printed timetable, also print it." | `opt` |
| "The student pays the fees either by card or by bank transfer." | `alt` |
| "If registration is closed, refuse and stop." | `break` |
| "Email the student and the advisor at the same time." | `par` |

---

## Exercise 9

```mermaid
sequenceDiagram
    actor Registrar
    participant S as service: WaitlistService
    participant C as course: Course
    participant W as waitlist: Waitlist
    Registrar->>S: promote(course, waitlist)
    S->>C: hasSeatLeft()
    C-->>S: seat left?
    break no seat left
        S-->>Registrar: undefined
    end
    S->>W: next()
    W-->>S: next
    break waitlist is empty (next is undefined)
        S-->>Registrar: undefined
    end
    S->>C: addStudent(next)
    S-->>Registrar: next
```

---

## Exercise 10

```typescript
enrollAll(student: Student, courses: Course[]): number {
  let acceptedCount = 0;
  for (const course of courses) {
    if (course.isOpen()) {
      const credits = course.getCredits();
      if (student.addCredits(credits)) {
        acceptedCount++;
      }
    }
  }
  return acceptedCount;
}
```

---

## Exercise 11

### Three Mistakes

| # | Line of the diagram | What is wrong | Correction |
| --- | --- | --- | --- |
| 1 | `S->>E: new Enrollment(student, course)` | Creates the `Enrollment` object (with `create participant E as enrollment: Enrollment`) **before** checking `course.isOpen()`, so an enrollment is created even if the course is closed. | Check `S->>C: isOpen()` first, and move `create participant E as enrollment: Enrollment` and `S->>E: new Enrollment(student, course)` inside the `alt course is open` branch. |
| 2 | `C->>S: true` | Uses a solid synchronous call arrow (`->>`) instead of a dashed return arrow (`-->>`) for a returned value, and fixes the label to `true` even though either outcome is possible. | `C-->>S: open?` |
| 3 | `S->>C: seats = seats - 1` | Directly mutates internal state (`seats = seats - 1`) instead of sending a method call to `Course`, violating encapsulation and UML message notation. | `S->>C: addStudent(student)` |

### Corrected Sequence Diagram

```mermaid
sequenceDiagram
    actor User
    participant S as service: EnrollmentService
    participant C as course: Course
    User->>S: enroll(student, course)
    S->>C: isOpen()
    C-->>S: open?
    alt course is open
        S->>C: addStudent(student)
        create participant E as enrollment: Enrollment
        S->>E: new Enrollment(student, course)
        S-->>User: enrollment
    else course is closed
        S-->>User: undefined
    end
```
