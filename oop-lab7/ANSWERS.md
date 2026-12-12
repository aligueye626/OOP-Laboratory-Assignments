# OOP Lab 7 — UML, Part 3: From Sequence Diagrams to Code

## Part A — From Diagram to Code

## Step 1

### Question 1

- **(a)** `User` (drawn as an `actor`) is not an object in the program; it represents the external user or caller initiating the transfer.
- **(b)** Return messages: **3** (`true`), **5** (`true`), and **7** (`transfer`).
- **(c)** Required `Wallet` methods:
  - `withdraw(amount)` — message **2** (`withdraw(5000)`)
  - `deposit(amount)` — message **4** (`deposit(5000)`)
- **(d)** The `transfer: Transfer` box sits lower than the other boxes because the `Transfer` object does not exist when the interaction begins; it is created partway through the sequence at message **6** (`new Transfer(from, to, 5000)`).
- **(e)** A transfer coordinates two distinct `Wallet` objects (`from` and `to`) and creates a `Transfer` record. Placing this workflow in `TransferService` keeps `Wallet` focused on managing its own balance and invariants (single responsibility) without coupling `Wallet` to `Transfer` or multi-wallet coordination.

---

## Step 2

Implemented `Wallet`, `Transfer`, and `TransferService.transfer(from, to, amount)` in `oop-lab7/transfer.ts` following the Step 1 message order (ignoring boolean return values at this step).

- **Observed Checkpoint 2 output (`node oop-lab7/transfer.ts`):**
  ```text
  Awa → Moussa: 5000 FCFA
  15000 8000
  ```

---

## Step 3

### Prediction 1

- **Expected prediction (two new output lines when Moussa tries to send 50,000 FCFA):**
  ```text
  Moussa → Awa: 50000 FCFA
  65000 8000
  ```
  `moussa.withdraw(50000)` returns `false` and leaves Moussa's balance at `8000`, but `transfer()` ignores the return value, still calls `awa.deposit(50000)` (raising Awa's balance from `15000` to `65000`), and still creates and returns a `Transfer`.
- **Observed result (`node oop-lab7/transfer.ts`):**
  ```text
  Moussa → Awa: 50000 FCFA
  65000 8000
  ```

### Question 2

- **(a)** Awa's extra 50,000 FCFA was created out of thin air: `moussa.withdraw(50000)` refused the withdrawal and returned `false` without debiting Moussa, but `TransferService.transfer()` ignored that result and still called `awa.deposit(50000)`.
- **(b)** The missing scenario is the **refused withdrawal (insufficient balance)** path. The boolean return value of message **3** (the result of `from.withdraw(amount)`) decides between the success branch (`true`) and the refusal branch (`false`).

---

## Step 4

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant S as service: TransferService
    participant From as from: Wallet
    participant To as to: Wallet
    User->>S: transfer(from, to, 5000)
    S->>From: withdraw(5000)
    From-->>S: accepted?
    alt withdrawal accepted
        S->>To: deposit(5000)
        To-->>S: true
        create participant T as transfer: Transfer
        S->>T: new Transfer(from, to, 5000)
        S-->>User: transfer
    else withdrawal refused
        S-->>User: undefined
    end
```

### Question 3

After changing `TransferService.transfer()` to return `Transfer | undefined`, running `tsc -p oop-lab7/tsconfig.json` produced:

```text
oop-lab7/transfer.ts(62,13): error TS18048: 't1' is possibly 'undefined'.
oop-lab7/transfer.ts(66,13): error TS18048: 't2' is possibly 'undefined'.
```

**Why this happens:** Because `transfer()` can now return `undefined` when withdrawal is refused, TypeScript under `"strict": true` treats `t1` and `t2` as `Transfer | undefined` and refuses to allow `.describe()` to be called directly without handling the `undefined` case. Replacing `t1.describe()` and `t2.describe()` with optional chaining (`t1?.describe()` and `t2?.describe()`) resolved both errors.

- **Observed Checkpoint 4 output (`node oop-lab7/transfer.ts`):**
  ```text
  Awa → Moussa: 5000 FCFA
  15000 8000
  undefined
  15000 8000
  ```

---

## Step 5

### Prediction 2

- **Expected prediction (four output lines with the teammate's rewritten `transfer` method):**
  ```text
  Awa → Moussa: 5000 FCFA
  15000 8000
  undefined
  65000 8000
  ```
  On `t2`, `awa.deposit(50000)` executes **first** and adds `50000` to Awa's balance (`65000`); then `moussa.withdraw(50000)` returns `false`, so `transfer()` returns `undefined` without undoing the deposit.
- **Observed result (`node oop-lab7/transfer.ts` with teammate's method):**
  ```text
  Awa → Moussa: 5000 FCFA
  15000 8000
  undefined
  65000 8000
  ```

### Question 4

**Actual message order sent by the teammate's implementation:**
1. `to.deposit(amount)` (returns `received`)
2. `from.withdraw(amount)` (returns `sent`)
3. *(Only if `received && sent`)* `new Transfer(from, to, amount)`
4. Return `transfer` (or `undefined`) to the caller

**Comparison with Step 4 diagram:** `to.deposit(amount)` moved **before** `from.withdraw(amount)` and outside the `withdrawal accepted` branch. Because the deposit now happens before confirming that the sender has sufficient funds, the Step 3 bug returns: when Moussa's withdrawal fails, the method returns `undefined`, yet Awa has already received 50,000 FCFA that was never deducted from Moussa.

*(The original `transfer()` implementation was restored afterward and verified to reproduce Checkpoint 4 output.)*

---

## Part B — From Code to Diagram

## Step 6

### Prediction 3

- **Expected prediction (four new output lines for Fatou with balance `10000`):**
  ```text
  2 1000
  Water true
  Electricity false
  Internet true
  ```
  Water (`4000`) succeeds (`balance = 6000`), Electricity (`9000`) fails because `9000 > 6000`, and Internet (`5000`) succeeds (`balance = 1000`), leaving 2 bills paid and `1000` FCFA remaining.
- **Observed result (`node oop-lab7/transfer.ts`):**
  ```text
  2 1000
  Water true
  Electricity false
  Internet true
  ```

### Sequence Diagram (`payer.payAll(fatou, bills)`)

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant P as payer: BillPayer
    participant W as wallet: Wallet
    participant B as bill: Bill
    User->>P: payAll(wallet, bills)
    loop for each bill in bills
        P->>B: getAmount()
        B-->>P: amount
        P->>W: withdraw(amount)
        W-->>P: accepted?
        opt withdrawal accepted
            P->>B: markPaid()
        end
    end
    P-->>User: count
```

### Question 5

- **(a)** **`opt`** is appropriate for the `if`, because there is only one conditional action (`bill.markPaid()`) when `withdraw()` returns `true` and no `else` branch sending any message when `withdraw()` returns `false`.
- **(b)** **No** return arrow is drawn for `markPaid()`, because its return type is `void` and `BillPayer` does not use any return value from calling it.

---

## Step 7

### Question 6

| Diagram | Message | Receiver's class | Method in `transfer.ts`, with its return type |
| --- | --- | --- | --- |
| Step 4 | `withdraw(5000)` | `Wallet` | `withdraw(amount: number): boolean` |
| Step 4 | `deposit(5000)` | `Wallet` | `deposit(amount: number): boolean` |
| Step 4 | `new Transfer(from, to, 5000)` | `Transfer` | `constructor(from: Wallet, to: Wallet, amount: number)` |
| Step 6 | `getAmount()` | `Bill` | `getAmount(): number` |
| Step 6 | `withdraw(amount)` | `Wallet` | `withdraw(amount: number): boolean` |
| Step 6 | `markPaid()` | `Bill` | `markPaid(): void` |

### Class Diagram (`transfer.ts`)

```mermaid
classDiagram
    direction TB
    class Wallet {
        +withdraw(amount: number) boolean
        +deposit(amount: number) boolean
    }
    class Transfer {
        +Transfer(from: Wallet, to: Wallet, amount: number)
    }
    class TransferService
    class Bill {
        +getAmount() number
        +markPaid() void
    }
    class BillPayer
    Transfer "0..*" --> "1" Wallet : from
    Transfer "0..*" --> "1" Wallet : to
    TransferService ..> Wallet
    TransferService ..> Transfer
    BillPayer ..> Wallet
    BillPayer ..> Bill
```

---

## Part C — Cash-Out at an Agent

## Part C — first draft

*(Saved verbatim from Step 8 before coding and Step 10 review; not modified afterward.)*

```mermaid
sequenceDiagram
    actor User
    participant S as service: CashOutService
    participant A as agent: Agent
    participant F as fees: FeePolicy
    participant W as customer: Wallet
    participant N as notifier: Notifier
    User->>S: cashOut(customer, agent, amount)
    S->>A: isOpen()
    A-->>S: true/false
    alt agent is open
        S->>F: calculateFee(amount)
        F-->>S: fee
        S->>W: withdraw(total)
        W-->>S: true/false
        alt withdrawal accepted
            S->>A: addToFloat(amount)
            create participant R as receipt: Receipt
            S->>R: new Receipt(customer, agent, amount, fee)
            S-->>User: receipt
            opt amount >= 100000
                S-)N: sendAlert(customer, amount)
            end
        else withdrawal refused
            S-->>User: undefined
        end
    else agent is closed
        S-->>User: undefined
    end
```

## Part C — final

*(Renamed from `## Part C — working diagram` after Step 10 review against `oop-lab7/cashout.ts`.)*

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant S as service: CashOutService
    participant A as agent: Agent
    participant F as fees: FeePolicy
    participant W as customer: Wallet
    participant N as notifier: Notifier
    User->>S: cashOut(customer, agent, amount)
    S->>A: isOpen()
    A-->>S: open?
    alt agent is open
        S->>F: calculateFee(amount)
        F-->>S: fee
        S->>W: withdraw(amount + fee)
        W-->>S: accepted?
        alt withdrawal accepted
            S->>A: addToFloat(amount)
            create participant R as receipt: Receipt
            S->>R: new Receipt(customer, agent, amount, fee)
            opt amount >= 100000
                S-)N: sendAlert(customer, amount)
            end
            S-->>User: receipt
        else withdrawal refused
            S-->>User: undefined
        end
    else agent is closed
        S-->>User: undefined
    end
```

- **Observed Checkpoint 9 output (`node oop-lab7/cashout.ts`):**
  ```text
  Awa cashed out 20000 FCFA at Kiosk Médina, fee 200 FCFA
  undefined
  SMS to Awa: cash-out of 150000 FCFA
  Awa cashed out 150000 FCFA at Kiosk Médina, fee 1500 FCFA
  undefined
  28300 170000
  ```

## Step 10

### Question 7

- **(a) Two changes made between the first draft and the final diagram:**
  1. **Moved `opt amount >= 100000` (`sendAlert`) before `S-->>User: receipt`:** In the first draft, the optional SMS alert appeared after returning `receipt` (mirroring the order of the prose requirements). While implementing `cashOut()` in TypeScript, code after a `return` statement cannot execute—and the required Checkpoint 9 output prints `SMS to Awa: cash-out of 150000 FCFA` before the caller logs `receipt.describe()`. Moving `opt` before the return makes the diagram match the real execution order.
  2. **Made `withdraw(amount + fee)` explicit and standardized return labels (`open?`, `accepted?`) with `autonumber`:** In the first draft, `withdraw(total)` hid the formula and boolean returns were written `true/false`. Updating them to `withdraw(amount + fee)` (contrasted with `addToFloat(amount)`) and using question-style return labels (`open?`, `accepted?`) makes the fee deduction and branch conditions unambiguous and consistent with the rest of the lab.

- **(b) Class Diagram (`cashout.ts`):**

```mermaid
classDiagram
    direction TB
    class CashOutService {
        +cashOut(customer: Wallet, agent: Agent, amount: number) Receipt | undefined
    }
    class FeePolicy {
        +calculateFee(amount: number) number
    }
    class Notifier {
        +sendAlert(customer: Wallet, amount: number) void
    }
    class Agent {
        -name: string
        -open: boolean
        -float: number
        +getName() string
        +isOpen() boolean
        +getFloat() number
        +addToFloat(amount: number) void
    }
    class Wallet {
        -owner: string
        -balance: number
        +getOwner() string
        +getBalance() number
        +withdraw(amount: number) boolean
        +deposit(amount: number) boolean
    }
    class Receipt {
        -amount: number
        -fee: number
        +Receipt(customer: Wallet, agent: Agent, amount: number, fee: number)
        +describe() string
    }
    CashOutService "0..*" --> "1" FeePolicy : fees
    CashOutService "0..*" --> "1" Notifier : notifier
    CashOutService ..> Wallet
    CashOutService ..> Agent
    CashOutService ..> Receipt
    Receipt "0..*" --> "1" Wallet : customer
    Receipt "0..*" --> "1" Agent : agent
    Notifier ..> Wallet
```

*(Solid associations `-->` show the two objects `CashOutService` keeps in private fields—`fees: FeePolicy` and `notifier: Notifier`—as well as `Receipt`'s stored `customer: Wallet` and `agent: Agent` fields; dashed dependencies `..>` show classes used only as parameters or local objects during a method call.)*

- **(c) Fourth test line refusal:** On `service.cashOut(awa, kiosk, 50000)`, `kiosk.isOpen()` returns `true` and `fees.calculateFee(50000)` returns `500`. Awa only has `28300` FCFA remaining, so the **last message sent before refusal** in the final sequence diagram is **message 6: `withdraw(amount + fee)`** (`customer.withdraw(50500)`), and its **return value** (message 7) is **`false`**, causing `cashOut()` to take the `withdrawal refused` branch and return `undefined`.
