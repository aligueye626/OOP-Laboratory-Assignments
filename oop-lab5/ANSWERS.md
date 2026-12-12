# Lab 5 — UML, Part 1: Class Diagrams

## Part A — From Diagram to Code

## Step 1

```mermaid
classDiagram
    class Restaurant {
        -name: string
        -address: string
        +getName() string
    }
```

## Step 4

### Prediction 1

Predicted outcomes (derived from the UML diagrams of Steps 1 and 3 before adding the three lines) alongside the actual TypeScript compiler diagnostics observed when running `tsc -p oop-lab5/tsconfig.json`:

| Line | Will it be underlined in red? Which symbol in the diagrams of Steps 1 and 3 tells you? | The error message |
| --- | --- | --- |
| `(a)` `const water = new MenuItem("Water", 300);` | **Yes.** `<<abstract>>` on `MenuItem` in Step 3 indicates an abstract class that cannot be instantiated directly. | `oop-lab5/order.ts(72,15): error TS2511: Cannot create an instance of an abstract class.` |
| `(b)` `console.log(thieb.category());` | **Yes.** `#` (`#category() string`) on `MenuItem` and `Dish` in Step 3 indicates a `protected` method, accessible only inside the class and its subclasses. | `oop-lab5/order.ts(73,19): error TS2445: Property 'category' is protected and only accessible within class 'Dish' and its subclasses.` |
| `(c)` `console.log(awa.name);` | **Yes.** `-` (`-name: string`) on `Customer` in Step 1 indicates a `private` field, accessible only inside `Customer`. | `oop-lab5/order.ts(74,17): error TS2341: Property 'name' is private and only accessible within class 'Customer'.` |

**Observed verification:** All three lines produced the exact errors predicted from the UML symbols. After recording the diagnostics and removing the three lines, `tsc -p oop-lab5/tsconfig.json` passed with 0 errors and `node oop-lab5/order.ts` produced the Checkpoint 3 output.

## Step 5

### Question 1

- **(a)** **Yes** — `0..*`, at the `Order` end.
- **(b)** **No** — `1`, at the `Customer` end.
- **(c)** **Yes** — `0..*`, at the `OrderLine` end.
- **(d)** **No** — `1`, at the `MenuItem` end.

## Step 6

### Question 2

If an `Order` only held a `MenuItem[]` list without `OrderLine`, there would be nowhere to store the quantity ordered for each item (or its line subtotal). You would have to either repeat the same `MenuItem` object multiple times in the array—making quantity updates, duplicate handling, and itemized summaries error-prone—or maintain a separate parallel array of quantities that can easily fall out of sync.

*(Checkpoint 6 verified: `new OrderLine(thieb, 2).subtotal()` printed `5000` before that test line was removed in Step 7.)*

## Step 7

### Question 3

An `Order` exclusively owns its `OrderLine` instances (creating them and ending their lifecycle when the order is discarded), whereas an `OrderLine` only references a shared `MenuItem` owned by the restaurant's menu that continues to exist independently.

## Step 8

### Question 4

- **(a)** **No, the code is not wrong.** The association `Customer "1" -- "0..*" Order` states a domain relationship (a customer may place zero or more orders, and each order belongs to one customer), which is already represented in code by `Order`'s `private customer: Customer` reference. UML does not require storing references in both directions unless the program needs to navigate directly from a `Customer` to its `Order`s; omitting an unused `orders` array on `Customer` avoids keeping two references synchronized.
- **(b)** **Neither is inherently wrong, because they describe different moments, but they currently disagree:** the diagram models the business rule for a valid/completed order (`1..*` lines), whereas the code allows an order to be constructed empty and populated incrementally via `addLine()`. To make them agree, either:
  - **Change the code:** require an initial item and quantity in `Order`'s constructor (`constructor(customer: Customer, firstItem: MenuItem, quantity: number)`) so no `Order` can exist with zero lines, **or**
  - **Change the diagram:** update the multiplicity at the `OrderLine` end to `0..*` to reflect that an order starts empty while lines are added.

---

## Part B — From Code to Diagram

## Part B diagram

```mermaid
classDiagram
    direction TB
    class Trackable {
        <<interface>>
        +location() string
    }
    class Courier {
        -name: string
        -position: string
        +getName() string
        +moveTo(place: string) void
        +location() string
    }
    class DeliveryBike {
        -plate: string
        -gpsFix: string
        +location() string
    }
    class DeliveryZone {
        -name: string
        +getName() string
        +addCourier(courier: Courier) void
        +removeCourier(courier: Courier) boolean
        +firstAvailable() Courier | undefined
    }
    class Dispatcher {
        +assign(orderRef: string, zone: DeliveryZone) string | undefined
    }
    Trackable <|.. Courier
    Trackable <|.. DeliveryBike
    DeliveryZone "0..*" o-- "0..*" Courier
    Dispatcher ..> DeliveryZone
    Dispatcher ..> Courier
```

## Step 10

### Prediction 2

- **Expected prediction (two new output lines):**
  ```text
  Moussa
  undefined Moussa Médina
  ```
- **Observed result (`node oop-lab5/dispatch.ts`):**
  ```text
  Moussa
  undefined Moussa Médina
  ```

### Question 5

Lines `77` and `88–90` of `dispatch.ts` show that composition (filled diamond) at `DeliveryZone` is wrong:

```typescript
const moussa = new Courier("Moussa", "Plateau");
// ...
plateau.removeCourier(moussa);
medina.addCourier(moussa);
moussa.moveTo("Médina");
```

`moussa` is created independently outside any `DeliveryZone`, continues to exist after being removed from `plateau`, and is subsequently added to `medina`. Composition would imply `DeliveryZone` exclusively owns each `Courier` and controls its lifetime, which contradicts this behavior.

*(Multiplicity note from the code: `DeliveryZone` stores `Courier[]` so one zone holds `0..*` couriers, and `addCourier()` does not prevent the same `Courier` from being added to multiple zones, giving `0..*` at both ends.)*

## Step 11

### Question 6

To justify a solid association line instead of a dashed dependency arrow, `Dispatcher` would need a stored field (attribute) referencing `DeliveryZone` across calls—such as `private zone: DeliveryZone;` or `private zones: DeliveryZone[] = [];`—rather than merely receiving `zone: DeliveryZone` temporarily as a method parameter to `assign()`.

## Step 12

### Question 7

| Relationship | Line number in `dispatch.ts` | That line of code |
| --- | --- | --- |
| `Courier` realizes `Trackable` | 5 | `class Courier implements Trackable {` |
| `DeliveryBike` realizes `Trackable` | 27 | `class DeliveryBike implements Trackable {` |
| `DeliveryZone` aggregates `Courier` (`0..*` to `0..*`) | 43 | `private couriers: Courier[] = [];` |
| `Dispatcher` depends on `DeliveryZone` | 70 | `assign(orderRef: string, zone: DeliveryZone): string \| undefined {` |
| `Dispatcher` depends on `Courier` | 71 (and 73) | `const courier = zone.firstAvailable();` / `return \`${courier.getName()} takes ${orderRef} in ${zone.getName()}\`;` |

---

## Part C — When the Diagram Stops Telling the Truth

## Step 13

### Prediction 3

- **Expected prediction (two new output lines):**
  ```text
  6500 5000
  26500 25000
  ```
  Awa's order starts at `2 × 2500 + 3 × 500 = 6500`, and Fatou's copy holds only line 0 (`2 × 2500 = 5000`). Changing line 0's quantity to `10` turns that line into `10 × 2500 = 25000`, so Awa's total becomes `25000 + 1500 = 26500` and Fatou's shared line also jumps to `25000`.
- **Observed result (`node oop-lab5/order.ts` during Step 13):**
  ```text
  6500 5000
  26500 25000
  ```

### Checkpoint 13 Explanation

Fatou's order total changed even though nobody called any method on `copy` because `copy.addExistingLine(order.getLines()[0])` stored a reference to the exact same `OrderLine` instance owned by Awa's order. When `order.getLines()[0].changeQuantity(10)` mutated that shared `OrderLine`, both orders observed the new quantity immediately.

## Step 14

### Question 8

The broken part of the composition claim is **exclusive ownership** ("each order line belongs to **exactly one** order, which owns it"): a single `OrderLine` object now belongs to two orders at once and can be mutated from outside either order.

- `getLines()` broke composition by **handing parts out** of the order—returning a direct reference to the internal `OrderLine[]` array and exposing `Order`'s private `OrderLine` objects to outside code.
- `addExistingLine(line: OrderLine)` broke composition by **taking parts in** from outside—allowing an order to adopt an already-existing `OrderLine` created and owned by another order instead of creating its own private line.

## Step 15

Refactored `Order` and `OrderLine` in `oop-lab5/order.ts` to restore composition: removed `getLines()` and `addExistingLine()`, added `getItem()` and `getQuantity()` to `OrderLine`, and added `copyFrom(other: Order)` and validated `changeQuantity(index, quantity)` to `Order`.

- **Observed Checkpoint 15 final lines (`node oop-lab5/order.ts`):**
  ```text
  6500 6500
  true false
  26500 6500
  ```
  Updating Awa's line 0 to quantity `10` changed only Awa's total (`26500`), leaving Fatou's independent copy unchanged (`6500`).

## Step 16

### Question 9

Applying the three inheritance tests to `Courier extends Customer`:

1. **Is-a test — fails first:** A courier is **not** a kind of customer. Sharing two contact fields (`name` and `phone`) is an incidental overlap in data, not a specialization relationship.
2. **Substitution test — also fails:** Code expecting a `Customer` (for example, placing an `Order`) cannot meaningfully substitute a `Courier` acting in a delivery role.
3. **Stability test — also fails:** The same person could be a customer today and a courier tomorrow (or both at once), so baking the role into a subclass hierarchy is unstable.

**Design without inheritance:** Keep `Courier` and `Customer` as two independent classes with no generalization arrow between them. If contact details need to be shared without duplicating fields, extract a `ContactInfo` class (`name`, `phone`) and compose it into both classes (`Customer "1" *-- "1" ContactInfo` and `Courier "1" *-- "1" ContactInfo`), or keep the simple fields separate on each class.

---

## Part D — Choose the Relationship

## Step 17

### Question 10

```mermaid
classDiagram
    direction LR
    class PromoCalculator
    class Order
    class Menu
    class MenuSection
    class MenuItem
    class Restaurant
    class Courier
    PromoCalculator ..> Order : applies
    Menu "1" *-- "1..*" MenuSection : contains
    MenuSection "0..*" o-- "0..*" MenuItem : lists
    Restaurant "0..*" -- "0..*" Courier : works with
```

| # | Relationship | Reason, in one sentence |
| --- | --- | --- |
| 1 | **Dependency** (`PromoCalculator ..> Order`) | `PromoCalculator.apply()` uses `Order` only as a method parameter to compute a discount and keeps no field referencing it. |
| 2 | **Composition** (`Menu "1" *-- "1..*" MenuSection`) | `Menu` creates and exclusively owns its `MenuSection`s, and a section has no meaning or lifetime outside its menu. |
| 3 | **Aggregation** (`MenuSection "0..*" o-- "0..*" MenuItem`) | A `MenuSection` groups `MenuItem`s, but the same item (such as Bissap) can appear in multiple sections and exists independently of any single section. |
| 4 | **Association** (`Restaurant "0..*" -- "0..*" Courier`) | Restaurants and couriers have a many-to-many working relationship where neither class is a part of or owns the other. |

---

## Part E — Model a Bus Cooperative

## Part E — first draft

*(Saved verbatim at the end of Step 21 before the Step 22 review; not modified afterward.)*

```mermaid
classDiagram
    direction TB
    class Insurable {
        <<interface>>
        +insuranceExpiry() Date
    }
    class Vehicle {
        <<abstract>>
        -plateNumber: string
        -seatingCapacity: number
    }
    class Minibus
    class Taxi {
        -farePerKm: number
    }
    class Route {
        -name: string
    }
    class Stop {
        -name: string
    }
    class Driver {
        -name: string
        -licenceNumber: string
    }
    class Trip {
        -date: Date
    }
    class Ticket {
        -number: string
        -price: number
    }
    class FareCalculator {
        +computePrice(route: Route, stopsTravelled: number) number
    }
    Vehicle <|-- Minibus
    Vehicle <|-- Taxi
    Insurable <|.. Vehicle
    Insurable <|.. Driver
    Minibus "0..*" -- "1" Route : serves
    Trip "0..*" -- "1" Driver : driven by
    Trip "0..*" -- "1" Vehicle : uses
    Trip "0..*" -- "1" Route : follows
    Trip "1" *-- "0..*" Ticket : sells
    Route "0..*" o-- "1..*" Stop : ordered stops
    FareCalculator ..> Route : computes price from
```

## Part E — final

```mermaid
classDiagram
    direction TB
    class Insurable {
        <<interface>>
        +insuranceExpiry() Date
    }
    class Vehicle {
        <<abstract>>
        -plateNumber: string
        -seatingCapacity: number
        +insuranceExpiry() Date
    }
    class Minibus
    class Taxi {
        -farePerKm: number
    }
    class Route {
        -name: string
    }
    class Stop {
        -name: string
    }
    class Driver {
        -name: string
        -licenceNumber: string
        +insuranceExpiry() Date
    }
    class Trip {
        -date: Date
    }
    class Ticket {
        -number: string
        -price: number
    }
    class FareCalculator {
        +computePrice(route: Route, stopsTravelled: number) number
    }
    Vehicle <|-- Minibus
    Vehicle <|-- Taxi
    Insurable <|.. Vehicle
    Insurable <|.. Driver
    Minibus "0..*" -- "1" Route : serves
    Trip "0..*" -- "1" Driver : driven by
    Trip "0..*" -- "1" Vehicle : uses
    Trip "0..*" -- "1" Route : follows
    Trip "1" *-- "0..*" Ticket : sells
    Route "0..*" o-- "2..*" Stop : ordered stops
    FareCalculator ..> Route : computes price from
```

## Step 22

### Question 11

| Classes | Relationship | Requirement sentence that justifies it |
| --- | --- | --- |
| `Minibus`, `Vehicle` | Generalization (`Vehicle <\|-- Minibus`) | "Each vehicle is either a minibus (which serves one fixed route) or a taxi (which has a fare per kilometre). There is no such thing as a plain vehicle." |
| `Taxi`, `Vehicle` | Generalization (`Vehicle <\|-- Taxi`) | "Each vehicle is either a minibus (which serves one fixed route) or a taxi (which has a fare per kilometre). There is no such thing as a plain vehicle." |
| `Vehicle`, `Insurable` | Realization (`Insurable <\|.. Vehicle`) | "Vehicles and drivers must both be able to report `insuranceExpiry(): Date`. They are not the same kind of thing." |
| `Driver`, `Insurable` | Realization (`Insurable <\|.. Driver`) | "Vehicles and drivers must both be able to report `insuranceExpiry(): Date`. They are not the same kind of thing." |
| `Minibus`, `Route` | Association (`Minibus "0..*" -- "1" Route`) | "Each vehicle is either a minibus (which serves one fixed route)..." |
| `Trip`, `Driver` | Association (`Trip "0..*" -- "1" Driver`) | "A trip records a date, the driver, the vehicle and the route. A driver makes many trips, and so does a vehicle." |
| `Trip`, `Vehicle` | Association (`Trip "0..*" -- "1" Vehicle`) | "A trip records a date, the driver, the vehicle and the route. A driver makes many trips, and so does a vehicle." |
| `Trip`, `Route` | Association (`Trip "0..*" -- "1" Route`) | "A trip records a date, the driver, the vehicle and the route." |
| `Trip`, `Ticket` | Composition (`Trip "1" *-- "0..*" Ticket`) | "During a trip, tickets are sold. A ticket has a number and a price, belongs to exactly one trip, and means nothing without it." |
| `Route`, `Stop` | Aggregation (`Route "0..*" o-- "2..*" Stop`) | "A route has a name and an ordered list of stops. The same stop, for example Colobane, is used by several routes." |
| `FareCalculator`, `Route` | Dependency (`FareCalculator ..> Route`) | "A fare calculator computes a ticket price from a route and a number of stops travelled. It keeps nothing." |

- **(a) Hardest relationship to choose:** Choosing the exact relationship and multiplicities between `Route` and `Stop` (aggregation vs. composition, and the lower bound on stops) was the hardest decision. Because the requirements explicitly state that "the same stop, for example Colobane, is used by several routes", a `Stop` is shared across multiple wholes and survives independently—which ruled out composition (filled diamond) and settled on **aggregation** (`o--`), leaving `Trip`–`Ticket` as the single composition in the model.
- **(b) Two changes made between the first draft and the final diagram:**
  1. **Tightened `Route`–`Stop` multiplicity from `1..*` to `2..*` at the `Stop` end:** During review, a single stop cannot form a meaningful bus route with an ordered sequence of stops travelled, so requiring at least two stops (`2..*`—origin and destination) matches the domain requirements more accurately.
  2. **Explicitly declared `+insuranceExpiry() Date` on `Vehicle` and `Driver`:** In the first draft, `+insuranceExpiry() Date` appeared only inside `Insurable`. Adding it explicitly to both realizing classes makes the final diagram consistent with Part B (where `Courier` and `DeliveryBike` explicitly show `+location() string`) and clearly shows that every `Vehicle` subclass inherits the contract while `Driver` implements it independently.
