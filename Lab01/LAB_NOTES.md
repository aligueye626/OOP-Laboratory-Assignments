# Lab 1 — From Shared State to a First Class

## Part 0 — Setup Check

- Executed `hello.ts` with Node.js `v25.9.0`.
- Observed output: `Lab 1`.

---

## Part 1 — Day 1: Procedural Is Sufficient

- Executed the Day-1 version of `registration.ts`.
- Observed output: `[ 'Awa', 'Mamadou' ]`.

### Question 1
**Would you create a class for this program? One sentence why or why not.**

No, because managing a single list of students with two simple functions is clear and concise in procedural style, and introducing a class would add unnecessary structure for such a small program.

---

## Part 2 — The System Grows, and Cracks Appear

### 2.1 Activity — The Forgotten Push

#### Prediction 1
- **Predicted outcome:** An error during execution (runtime error). Adding `"Computer Networks"` only to `courseNames` leaves `enrolledStudents[2]` as `undefined`, so `enroll(2, "Ibrahima")` will fail at runtime when accessing `enrolledStudents[courseIndex].length`.
- **Observed outcome:** No error or warning appeared before execution. Courses 0 and 1 printed normally, and then the program crashed during execution on line 12 inside `enroll` (`if (enrolledStudents[courseIndex].length >= capacities[courseIndex])`) with `TypeError: Cannot read properties of undefined (reading 'length')`, called from `enroll(2, "Ibrahima")` on line 37.

#### Question 2
**What actually happened, and on which line? Did anything warn you before the program ran?**

The program threw a runtime `TypeError: Cannot read properties of undefined (reading 'length')` on line 12 of `registration.ts` (`if (enrolledStudents[courseIndex].length >= capacities[courseIndex])`), triggered by `enroll(2, "Ibrahima")` on line 37. Nothing warned before execution because pushing to `courseNames` alone is valid syntax and valid types, and nothing in the code enforces that the three parallel arrays remain synchronized.

### 2.2 Activity — Silent Corruption

#### Prediction 2
- **Predicted outcome:** After `capacities[0] = -100;`, `enroll(0, "Ibrahima")` (and any other enrollment into course 0) will silently return without adding the student, with no error or crash, because `enrolledStudents[0].length` (`0`) is already greater than or equal to `-100`.
- **Observed outcome:** Running the program with `capacities[0] = -100;` exited normally (exit code `0`) with no error or warning. Enrolling `"Awa"`, `"Mamadou"`, and `"Ibrahima"` into course 0 silently failed, printing `Object-Oriented Programming: [] capacity -100`, while course 1 still printed `Databases: [ 'Fatou' ] capacity 40`. After removing the corruption line, healthy output was restored.

#### Question 3
**Registration for this course is now completely broken, yet there is no error and no crash. Suppose this line were buried in a 100,000-line codebase maintained by ten developers. In two sentences: how would you locate it?**

I would search the entire codebase for every reference that writes to the global `capacities` array and inspect or instrument each assignment site with logging or debugger watchpoints to see where the negative value is introduced. Because any module can freely mutate shared state without raising an error, isolating the exact change would also likely require checking commit history with tools like `git blame` or `git bisect`.

---

## Part 3 — The Shotgun Change, Measured

### Question 4
**`importEnrollment` and `transferStudent` can both overfill a course. Which invariant from the lecture do they violate?**

They violate the **capacity invariant**: the number of enrolled students in a course must never exceed the course's capacity (`enrolledStudents[courseIndex].length <= capacities[courseIndex]`). When tested against a course with capacity `1`, `importEnrollment` and `transferStudent` pushed the roster to 3 students (`[ 'Awa', 'Mamadou', 'Fatou' ] capacity 1`) without enforcing the limit.

### 3.1 Function Modification Table ("Courses can be closed to registration")

| Function | Edited? | Are you certain it needed (or did not need) the check? |
| --- | --- | --- |
| `addCourse` | Yes | Yes — clearly needed to push `true` onto `registrationOpen` so all four parallel arrays stay aligned. |
| `enroll` | Yes | Yes — clearly needed the `registrationOpen[courseIndex]` check because it is the primary enrollment entry point. |
| `importEnrollment` | Yes | Uncertain — the requirement did not specify whether batch imports should respect closed registration or act as an administrative override; the check was added so closed courses reject new enrollments consistently. |
| `transferStudent` | Yes | Uncertain — the requirement did not state whether transferring into (or out of) a closed course is allowed; a policy decision was made to disallow transfers into a closed target course. |
| `withdraw` | No | Mostly confident, though not completely certain — closing registration typically stops new enrollments rather than withdrawals, but the one-sentence requirement did not explicitly confirm this. |
| `printCourse` | No | Yes — it only displays course information and does not alter enrollment state, so it does not need a registration guard. |

*(In addition to editing existing functions, a new `closeRegistration(courseIndex: number): void` function was added.)*

### Question 5
**Total number of functions you edited for this one sentence of requirements:** `4`

*(Specifically, 4 existing functions were edited: `addCourse`, `enroll`, `importEnrollment`, and `transferStudent`, plus the new `closeRegistration` function.)*

### Question 6
**For `transferStudent`, is a transfer into a closed course allowed? You had to make a policy decision the requirement did not state. Where is that decision recorded for the next developer?**

No — in this implementation, transferring into a closed course is rejected (`if (!registrationOpen[toCourse]) return;`). That policy decision is recorded only implicitly in the body of `transferStudent` itself, so the next developer has no single authoritative place to find it and must read every function that accesses the shared arrays to understand and preserve the rule.

---

## Part 4 — The Class, Built Step by Step

### Prediction 3
- **Predicted outcome:** No, enrolling a student into `oop` can never change `databases`, because each `new Course()` creates an independent object instance with its own `enrolledStudents` array accessed through `this.enrolledStudents`.
- **Observed outcome:** Enrolling `"Awa"` and `"Mamadou"` into `oop` and `"Fatou"` into `databases` printed `[ 'Awa', 'Mamadou' ]` for `oop.enrolledStudents` and `[ 'Fatou' ]` for `databases.enrolledStudents`, confirming the two instances are completely independent.

### Question 7
**Total number of methods you edited this time:** `1`

*(Specifically, 1 existing method was edited: `enroll`, alongside adding the `registrationOpen` field and the `closeRegistration` method.)*

**Comparison with Question 5 (one sentence):** Implementing the exact same requirement required editing **1** method instead of **4** functions because the course's data and enrollment rules are localized inside the `Course` class rather than spread across separate functions manipulating shared parallel arrays.

---

## Comparison: Procedural (`registration.ts`) vs. Class (`course.ts`)

| Aspect | Procedural (`registration.ts`) | Class (`course.ts`) |
| --- | --- | --- |
| **State organization** | Split across four parallel global arrays (`courseNames`, `capacities`, `enrolledStudents`, `registrationOpen`) indexed by `courseIndex`. | Grouped together inside each `Course` instance (`capacity`, `enrolledStudents`, `registrationOpen`). |
| **Synchronization** | Maintained only by developer discipline; forgetting one `.push()` causes runtime crashes. | Guaranteed per instance when `new Course()` initializes all fields together. |
| **Rule enforcement** | Duplicated and easily bypassed by rule-free functions like `importEnrollment` and `transferStudent`. | Centralized inside `Course` methods (`enroll`, `closeRegistration`, `withdraw`). |
| **Cost of new requirement** | **Shotgun change** — 4 existing functions edited (Question 5), with ambiguous policy decisions scattered across functions. | **Localized change** — 1 existing method edited (Question 7). |
| **Remaining vulnerability** | Any external code can directly corrupt global arrays (`capacities[0] = -100`). | External code can still directly corrupt public fields (`oop.capacity = -100`). |

---

## Part 5 — The Open Door

### Question 8
**The line executed without complaint, and the rules in `enroll` are now meaningless — the object is responsible for its state, yet outside code can still bypass its behaviour. What is missing from the class?**

**Encapsulation** (access control / private fields, also called information hiding) is missing from the class.

### Final Observations from Part 5
- Temporarily adding `oop.capacity = -100;` at the bottom of `course.ts` ran with zero errors or warnings and set `oop.capacity` to `-100`.
- Although the `Course` class successfully solves parallel-array desynchronization and eliminates shotgun changes by localizing data with its rules (`4` functions edited in Question 5 vs. `1` method edited in Question 7), leaving its fields publicly writable leaves an "open door" that allows outside code to break class invariants without going through `enroll` or other methods.
- The experimental `oop.capacity = -100;` line was removed from `course.ts` after observation; closing this open door through encapsulation is where Lab 2 begins.

### Summary of Concepts Observed

| What Happened | Concept |
| --- | --- |
| The forgotten `push` in `registration.ts` | State synchronized only by convention |
| `capacities[0] = -100`, no error anywhere | Silent corruption of shared state |
| One requirement, 4 functions edited (Question 5) | Shotgun change |
| The same requirement, 1 method edited (Question 7) | Rules localized with their data |
| `oop.capacity = -100` still executed | The open door (lack of encapsulation) |
