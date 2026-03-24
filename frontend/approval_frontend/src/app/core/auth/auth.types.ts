export interface AuthUser {
  id: number;
  name: string;
  email?: string;
  employee_code?: string;
  role_id: number;
  role_name: string;
  department?: string | null;
}
