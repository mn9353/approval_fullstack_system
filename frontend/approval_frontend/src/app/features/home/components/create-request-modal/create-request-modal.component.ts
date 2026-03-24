import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

export interface CreateRequestPayload {
  title: string;
  description: string;
  request_type: 'LEAVE' | 'EXPENSE' | 'GENERAL';
  leave_from?: string | null;
  leave_to?: string | null;
}

@Component({
  selector: 'app-create-request-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './create-request-modal.component.html',
  styleUrl: './create-request-modal.component.css'
})
export class CreateRequestModalComponent {
  private readonly fb = inject(FormBuilder);

  @Input() isSubmitting = false;
  @Input() errorMessage = '';
  @Input() successMessage = '';

  @Output() close = new EventEmitter<void>();
  @Output() submitRequest = new EventEmitter<CreateRequestPayload>();

  readonly requestTypes: Array<'LEAVE' | 'EXPENSE' | 'GENERAL'> = ['LEAVE', 'EXPENSE', 'GENERAL'];

  readonly form = this.fb.nonNullable.group({
    title: ['', Validators.required],
    description: ['', Validators.required],
    request_type: ['LEAVE' as 'LEAVE' | 'EXPENSE' | 'GENERAL', Validators.required],
    leave_from: [''],
    leave_to: ['']
  });

  get isLeaveType(): boolean {
    return this.form.controls.request_type.value === 'LEAVE';
  }

  onClose(): void {
    this.close.emit();
  }

  onSubmit(): void {
    if (this.form.invalid || this.isSubmitting) {
      this.form.markAllAsTouched();
      return;
    }

    const payload = this.form.getRawValue();

    if (payload.request_type === 'LEAVE' && (!payload.leave_from || !payload.leave_to)) {
      this.form.controls.leave_from.markAsTouched();
      this.form.controls.leave_to.markAsTouched();
      return;
    }

    this.submitRequest.emit({
      title: payload.title,
      description: payload.description,
      request_type: payload.request_type,
      leave_from: payload.request_type === 'LEAVE' ? payload.leave_from : null,
      leave_to: payload.request_type === 'LEAVE' ? payload.leave_to : null
    });
  }

  resetForm(): void {
    this.form.reset({
      title: '',
      description: '',
      request_type: 'LEAVE',
      leave_from: '',
      leave_to: ''
    });
  }
}
