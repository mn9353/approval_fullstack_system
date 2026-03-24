import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ApprovalApiService } from '../../core/api/approval-api.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly apiService = inject(ApprovalApiService);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  readonly loginForm = this.fb.nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required]
  });

  isSubmitting = false;
  errorMessage = '';
  successMessage = '';

  onSubmit(): void {
    if (this.loginForm.invalid || this.isSubmitting) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.apiService.login(this.loginForm.getRawValue())
      .subscribe({
        next: (response) => {
          const user = this.authService.setSessionFromLoginResponse(response);
          if (!user) {
            this.errorMessage = 'Login succeeded but user data is missing in response.';
            this.isSubmitting = false;
            return;
          }

          this.successMessage = (response?.['message'] as string) ?? 'Login successful.';
          this.isSubmitting = false;
          this.router.navigateByUrl('/');
        },
        error: (error) => {
          this.errorMessage = error?.error?.message ?? 'Unable to login. Please check your credentials.';
          this.isSubmitting = false;
        }
      });
  }
}
