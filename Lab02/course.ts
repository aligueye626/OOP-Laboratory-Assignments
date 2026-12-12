class Course {
  private capacity = 30;
  private enrolledStudents: string[] = [];
  private registrationOpen = true;

  enroll(student: string): boolean {
    if (!this.registrationOpen) {
      return false;
    }
    if (this.enrolledStudents.length >= this.capacity) {
      return false;
    }
    if (this.enrolledStudents.includes(student)) {
      return false;
    }
    this.enrolledStudents.push(student);
    return true;
  }

  closeRegistration(): void {
    this.registrationOpen = false;
  }

  withdraw(student: string): boolean {
    const pos = this.enrolledStudents.indexOf(student);
    if (pos < 0) {
      return false;
    }
    this.enrolledStudents.splice(pos, 1);
    return true;
  }

  getEnrollmentCount(): number {
    return this.enrolledStudents.length;
  }
}

const oop = new Course();
const databases = new Course();

oop.enroll("Awa");
oop.enroll("Mamadou");
databases.enroll("Fatou");

console.log(oop.getEnrollmentCount());
console.log(databases.getEnrollmentCount());

console.log(oop.enroll("Awa"));

oop.closeRegistration();
console.log(oop.enroll("Ousmane"));

console.log(oop.withdraw("Mamadou"));
console.log(oop.withdraw("Mamadou"));
console.log(oop.getEnrollmentCount());

// Part 5 — Tell, Don't Ask: the course owns the enrollment decision
const course = databases;
const student = "Ibrahima";
course.enroll(student);
console.log(course.getEnrollmentCount());
