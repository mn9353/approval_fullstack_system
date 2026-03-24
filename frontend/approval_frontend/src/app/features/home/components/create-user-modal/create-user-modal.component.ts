import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

export interface CreateUserPayload {
  name: string;
  email: string;
  password: string;
  department: string;
}

@Component({
  selector: 'app-create-user-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './create-user-modal.component.html',
  styleUrl: './create-user-modal.component.css'
})
export class CreateUserModalComponent {
  private readonly fb = inject(FormBuilder);

  @Input() isSubmitting = false;
  @Input() errorMessage = '';
  @Input() successMessage = '';
  @Input() departmentOptions: string[] = [];

  @Output() close = new EventEmitter<void>();
  @Output() submitUser = new EventEmitter<CreateUserPayload>();

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    department: ['', Validators.required]
  });

  onClose(): void {
    this.close.emit();
  }

  onSubmit(): void {
    if (this.form.invalid || this.isSubmitting) {
      this.form.markAllAsTouched();
      return;
    }

    const payload = this.form.getRawValue();
    this.submitUser.emit({
      name: payload.name,
      email: payload.email,
      password: payload.password,
      department: payload.department
    });
  }

  resetForm(): void {
    this.form.reset({
      name: '',
      email: '',
      password: '',
      department: ''
    });
  }
}
