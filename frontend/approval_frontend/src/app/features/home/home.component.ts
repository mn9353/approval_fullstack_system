import { CommonModule } from '@angular/common';
import { Component, ElementRef, HostListener, OnInit, ViewChild, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AllCommunityModule, ColDef, GridApi, GridReadyEvent } from 'ag-grid-community';
import { AgGridAngular } from 'ag-grid-angular';
import { ApprovalApiService } from '../../core/api/approval-api.service';
import { AuthService } from '../../core/auth/auth.service';
import { AuthUser } from '../../core/auth/auth.types';
import { CreateUserModalComponent, CreateUserPayload } from './components/create-user-modal/create-user-modal.component';
import { CreateRequestModalComponent, CreateRequestPayload as CreateRequestFormPayload } from './components/create-request-modal/create-request-modal.component';

type AdminTab = 'leadership' | 'managers' | 'users';
type ManagerTab = 'team' | 'mine';

interface EmployeeUser {
  id: number;
  name: string;
  email?: string;
  employee_code?: string;
  role_id: number;
  role_name: string;
  manager_id?: number | null;
  department?: string | null;
  is_active?: number;
}

interface GridEmployeeRow {
  id: number;
  employee_code: string;
  name: string;
  email: string;
  role_name: string;
  department: string;
  reports_to: string;
  status: string;
}

interface TeamRequestRow {
  id: number;
  title: string;
  description: string;
  request_type: string;
  leave_range: string;
  status: string;
  requested_by_name: string;
  requested_by_employee_code: string;
  requested_by_department: string;
}

interface MyRequestRow {
  id: number;
  title: string;
  description: string;
  request_type: string;
  leave_range: string;
  status: string;
  manager_comment: string;
  approved_by_name: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, AgGridAngular, CreateUserModalComponent, CreateRequestModalComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly apiService = inject(ApprovalApiService);
  private readonly router = inject(Router);

  @ViewChild('menuContainer') menuContainer?: ElementRef<HTMLElement>;
  @ViewChild(CreateUserModalComponent) createUserModal?: CreateUserModalComponent;

  readonly roleOptions = [
    { id: 1, name: 'ADMIN' },
    { id: 2, name: 'LEADERSHIP' },
    { id: 3, name: 'MANAGER' },
    { id: 4, name: 'EMPLOYEE' }
  ];

  readonly fallbackDepartments = ['DATA', 'TESTING', 'INTEGRATION', 'ERP'];

  readonly defaultColDef: ColDef<GridEmployeeRow> = {
    flex: 1,
    minWidth: 170,
    headerClass: 'center-header',
    cellStyle: { textAlign: 'center' },
    sortable: true,
    filter: true,
    floatingFilter: true,
    resizable: true
  };

  readonly modules = [AllCommunityModule];

  readonly leadershipColumnDefs: ColDef<GridEmployeeRow>[] = [
    { field: 'employee_code', headerName: 'Employee Code' },
    { field: 'name', headerName: 'Leadership Name' },
    { field: 'email', headerName: 'Email' },
    { field: 'department', headerName: 'Department' },
    { field: 'status', headerName: 'Status' }
  ];

  readonly managerColumnDefs: ColDef<GridEmployeeRow>[] = [
    { field: 'employee_code', headerName: 'Employee Code' },
    { field: 'name', headerName: 'Manager Name' },
    { field: 'email', headerName: 'Email' },
    { field: 'department', headerName: 'Department' },
    { field: 'reports_to', headerName: 'Reports To' },
    { field: 'status', headerName: 'Status' }
  ];

  readonly userColumnDefs: ColDef<GridEmployeeRow>[] = [
    { field: 'employee_code', headerName: 'Employee Code' },
    { field: 'name', headerName: 'Employee Name' },
    { field: 'email', headerName: 'Email' },
    { field: 'department', headerName: 'Department' },
    { field: 'reports_to', headerName: 'Reports To' },
    { field: 'status', headerName: 'Status' }
  ];

  readonly localeText = {
    filterOoo: 'Search...',
    searchOoo: 'Search...'
  };

  readonly pageSizes = [10, 20, 50];

  menuOpen = false;
  showAddUserModal = false;
  showCreateRequestModal = false;

  isLoadingUsers = false;
  isCreatingUser = false;
  isCreatingRequest = false;
  usersError = '';
  createError = '';
  createSuccess = '';
  requestCreateError = '';
  requestCreateSuccess = '';
  activeTab: AdminTab = 'users';

  managerTab: ManagerTab = 'team';

  isLoadingTeamRequests = false;
  isLoadingMyRequests = false;
  requestsError = '';
  myRequestsError = '';
  reviewMessage = '';
  reviewingRequestId: number | null = null;

  higherHierarchy = true;

  teamPage = 1;
  teamPageSize = 10;

  myPage = 1;
  myPageSize = 10;

  showStatusPopup = false;
  statusPopupMessages: string[] = [];

  user: AuthUser;
  private gridApi?: GridApi<GridEmployeeRow>;

  allUsers: EmployeeUser[] = [];
  leadershipRows: GridEmployeeRow[] = [];
  managerRows: GridEmployeeRow[] = [];
  userRows: GridEmployeeRow[] = [];

  teamRequests: TeamRequestRow[] = [];
  myRequests: MyRequestRow[] = [];
  requestComments: Record<number, string> = {};

  constructor() {
    const sessionUser = this.authService.getCurrentUser();
    if (!sessionUser) {
      this.router.navigateByUrl('/login');
      this.user = {
        id: 0,
        name: 'Guest',
        role_id: 0,
        role_name: 'UNKNOWN'
      };
      return;
    }

    this.user = sessionUser;
  }

  ngOnInit(): void {
    if (this.isAdmin) {
      this.loadUsers();
      return;
    }

    if (this.isLeadership) {
      this.loadTeamRequests(true);
      return;
    }

    if (this.isManager) {
      this.loadTeamRequests(false);
      this.loadMyRequests();
      return;
    }

    if (this.isEmployee) {
      this.loadMyRequests();
    }
  }

  get headerUserLabel(): string {
    return this.authService.getHeaderDisplayName(this.user);
  }

  get headerRoleLabel(): string {
    switch (this.user.role_id) {
      case 1:
        return 'ADMIN';
      case 2:
        return 'LEADERSHIP';
      case 3:
        return 'MANAGER';
      case 4:
        return 'EMPLOYEE';
      default:
        return this.user.role_name || 'UNKNOWN';
    }
  }

  get isAdmin(): boolean {
    return this.user.role_id === 1;
  }

  get isLeadership(): boolean {
    return this.user.role_id === 2;
  }

  get isManager(): boolean {
    return this.user.role_id === 3;
  }

  get isEmployee(): boolean {
    return this.user.role_id === 4;
  }

  get currentColumnDefs(): ColDef<GridEmployeeRow>[] {
    if (this.activeTab === 'managers') {
      return this.managerColumnDefs;
    }

    if (this.activeTab === 'users') {
      return this.userColumnDefs;
    }

    return this.leadershipColumnDefs;
  }

  get currentRows(): GridEmployeeRow[] {
    if (this.activeTab === 'managers') {
      return this.managerRows;
    }

    if (this.activeTab === 'users') {
      return this.userRows;
    }

    return this.leadershipRows;
  }

  get totalUsersCount(): number {
    return this.allUsers.length;
  }

  get leadershipCount(): number {
    return this.leadershipRows.length;
  }

  get managerCount(): number {
    return this.managerRows.length;
  }

  get userCount(): number {
    return this.userRows.length;
  }

  get departmentOptions(): string[] {
    const fromUsers = Array.from(new Set(this.allUsers
      .map((employee) => employee.department)
      .filter((department): department is string => !!department && department.trim().length > 0)))
      .sort();

    return fromUsers.length > 0 ? fromUsers : this.fallbackDepartments;
  }

  get totalTeamPages(): number {
    return Math.max(1, Math.ceil(this.teamRequests.length / this.teamPageSize));
  }

  get paginatedTeamRequests(): TeamRequestRow[] {
    const start = (this.teamPage - 1) * this.teamPageSize;
    return this.teamRequests.slice(start, start + this.teamPageSize);
  }

  get totalMyPages(): number {
    return Math.max(1, Math.ceil(this.myRequests.length / this.myPageSize));
  }

  get paginatedMyRequests(): MyRequestRow[] {
    const start = (this.myPage - 1) * this.myPageSize;
    return this.myRequests.slice(start, start + this.myPageSize);
  }

  setActiveTab(tab: AdminTab): void {
    this.activeTab = tab;
    this.gridApi?.paginationGoToFirstPage();
  }

  setManagerTab(tab: ManagerTab): void {
    this.managerTab = tab;
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  openCreateUserModal(): void {
    this.showAddUserModal = true;
    this.createError = '';
    this.createSuccess = '';
  }

  openCreateRequestModal(): void {
    this.showCreateRequestModal = true;
    this.requestCreateError = '';
    this.requestCreateSuccess = '';
  }

  closeCreateRequestModal(): void {
    this.showCreateRequestModal = false;
    this.requestCreateError = '';
    this.requestCreateSuccess = '';
  }

  closeCreateUserModal(): void {
    this.showAddUserModal = false;
    this.createError = '';
    this.createSuccess = '';
    this.createUserModal?.resetForm();
  }

  closeStatusPopup(): void {
    this.showStatusPopup = false;
    this.statusPopupMessages = [];
  }

  onGridReady(event: GridReadyEvent<GridEmployeeRow>): void {
    this.gridApi = event.api;
    this.gridApi.paginationGoToFirstPage();
  }

  loadUsers(): void {
    this.isLoadingUsers = true;
    this.usersError = '';

    this.apiService.getUsers()
      .subscribe({
        next: (response) => {
          const rawUsers = this.extractObjects(response, ['users', 'data', 'rows', 'result', 'items']);
          this.allUsers = rawUsers
            .map((employee) => this.normalizeUser(employee))
            .filter((employee): employee is EmployeeUser => !!employee);
          this.buildGridRows();
          this.gridApi?.paginationGoToFirstPage();
          this.isLoadingUsers = false;
        },
        error: (error) => {
          this.usersError = error?.error?.message ?? 'Unable to load users.';
          this.isLoadingUsers = false;
        }
      });
  }

  createUser(payload: CreateUserPayload): void {
    if (this.isCreatingUser) {
      return;
    }

    this.isCreatingUser = true;
    this.createError = '';
    this.createSuccess = '';

    this.apiService.createUser({
      ...payload,
      role_id: 4
    }).subscribe({
      next: (response) => {
        this.createSuccess = response?.message ?? 'Employee created successfully.';
        this.isCreatingUser = false;
        this.loadUsers();
        this.closeCreateUserModal();
      },
      error: (error) => {
        this.createError = error?.error?.message ?? 'Unable to create employee.';
        this.isCreatingUser = false;
      }
    });
  }

  createRequest(payload: CreateRequestFormPayload): void {
    if (this.isCreatingRequest) {
      return;
    }

    this.isCreatingRequest = true;
    this.requestCreateError = '';
    this.requestCreateSuccess = '';

    this.apiService.createRequest({
      user_id: this.user.id,
      title: payload.title,
      description: payload.description,
      request_type: payload.request_type,
      leave_from: payload.request_type === 'LEAVE' ? (payload.leave_from ?? null) : null,
      leave_to: payload.request_type === 'LEAVE' ? (payload.leave_to ?? null) : null
    }).subscribe({
      next: (response) => {
        this.isCreatingRequest = false;
        this.requestCreateSuccess = response?.message ?? 'Request created successfully.';
        this.closeCreateRequestModal();
        this.loadMyRequests();
      },
      error: (error) => {
        this.isCreatingRequest = false;
        this.requestCreateError = error?.error?.message ?? 'Unable to create request.';
      }
    });
  }

  loadTeamRequests(higherHierarchy: boolean): void {
    this.isLoadingTeamRequests = true;
    this.requestsError = '';
    this.reviewMessage = '';
    this.higherHierarchy = higherHierarchy;

    this.apiService.getTeamRequests(this.user.id, higherHierarchy)
      .subscribe({
        next: (response) => {
          const rows = this.extractObjects(response, ['requests', 'data', 'rows', 'result', 'items'])
            .map((request) => this.normalizeTeamRequest(request))
            .filter((request): request is TeamRequestRow => !!request);

          this.teamRequests = rows;
          this.teamPage = 1;
          this.isLoadingTeamRequests = false;
        },
        error: (error) => {
          this.requestsError = error?.error?.message ?? 'Unable to load team requests.';
          this.isLoadingTeamRequests = false;
        }
      });
  }

  loadMyRequests(): void {
    this.isLoadingMyRequests = true;
    this.myRequestsError = '';

    this.apiService.getMyRequests(this.user.id)
      .subscribe({
        next: (response) => {
          const rows = this.extractObjects(response, ['requests', 'data', 'rows', 'result', 'items'])
            .map((request) => this.normalizeMyRequest(request))
            .filter((request): request is MyRequestRow => !!request);

          this.detectStatusChanges(rows);
          this.myRequests = rows;
          this.myPage = 1;
          this.isLoadingMyRequests = false;
        },
        error: (error) => {
          this.myRequestsError = error?.error?.message ?? 'Unable to load my requests.';
          this.isLoadingMyRequests = false;
        }
      });
  }

  toggleHigherHierarchy(value: boolean): void {
    this.loadTeamRequests(value);
  }

  onTeamPageSizeChange(value: string): void {
    this.teamPageSize = Number(value);
    this.teamPage = 1;
  }

  onMyPageSizeChange(value: string): void {
    this.myPageSize = Number(value);
    this.myPage = 1;
  }

  goToTeamPage(page: number): void {
    if (page < 1 || page > this.totalTeamPages) {
      return;
    }

    this.teamPage = page;
  }

  goToMyPage(page: number): void {
    if (page < 1 || page > this.totalMyPages) {
      return;
    }

    this.myPage = page;
  }

  updateComment(requestId: number, comment: string): void {
    this.requestComments[requestId] = comment;
  }

  reviewRequest(request: TeamRequestRow, approved: 0 | 1): void {
    if (this.reviewingRequestId === request.id) {
      return;
    }

    this.reviewingRequestId = request.id;
    this.reviewMessage = '';

    this.apiService.reviewRequest({
      user_id: this.user.id,
      request_id: request.id,
      approved,
      manager_comment: this.requestComments[request.id] ?? ''
    }).subscribe({
      next: (response) => {
        this.reviewingRequestId = null;
        this.reviewMessage = response?.message ?? (approved === 1 ? 'Request approved.' : 'Request disapproved.');
        this.loadTeamRequests(this.isLeadership ? this.higherHierarchy : false);
      },
      error: (error) => {
        this.reviewingRequestId = null;
        this.requestsError = error?.error?.message ?? 'Unable to review request.';
      }
    });
  }

  getStatusClass(status: string): string {
    const normalized = status.toUpperCase();
    if (normalized === 'APPROVED') {
      return 'badge approved';
    }

    if (normalized === 'REJECTED' || normalized === 'DISAPPROVED') {
      return 'badge rejected';
    }

    return 'badge pending';
  }

  logout(): void {
    this.authService.logout();
    this.menuOpen = false;
    this.router.navigateByUrl('/login');
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.menuOpen || !this.menuContainer) {
      return;
    }

    const target = event.target as Node | null;
    if (!target || !this.menuContainer.nativeElement.contains(target)) {
      this.menuOpen = false;
    }
  }

  private buildGridRows(): void {
    const idToName = new Map<number, string>();
    for (const employee of this.allUsers) {
      idToName.set(employee.id, employee.name);
    }

    this.leadershipRows = this.allUsers
      .filter((employee) => employee.role_id === 2)
      .map((employee) => this.toGridRow(employee, '-'))
      .sort((a, b) => a.name.localeCompare(b.name));

    this.managerRows = this.allUsers
      .filter((employee) => employee.role_id === 3)
      .map((employee) => this.toGridRow(employee, this.resolveReportsTo(employee, idToName)))
      .sort((a, b) => a.name.localeCompare(b.name));

    this.userRows = this.allUsers
      .filter((employee) => employee.role_id === 4)
      .map((employee) => this.toGridRow(employee, this.resolveReportsTo(employee, idToName)))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  private resolveReportsTo(employee: EmployeeUser, idToName: Map<number, string>): string {
    if (!employee.manager_id) {
      return '-';
    }

    return idToName.get(employee.manager_id) ?? `ID ${employee.manager_id}`;
  }

  private toGridRow(employee: EmployeeUser, reportsTo: string): GridEmployeeRow {
    return {
      id: employee.id,
      employee_code: employee.employee_code ?? '-',
      name: employee.name,
      email: employee.email ?? '-',
      role_name: employee.role_name,
      department: employee.department ?? '-',
      reports_to: reportsTo,
      status: employee.is_active === 0 ? 'Inactive' : 'Active'
    };
  }

  private extractObjects(value: unknown, preferredKeys: string[]): Record<string, unknown>[] {
    const extracted = this.findObjectArray(value, preferredKeys);
    return extracted ?? [];
  }

  private findObjectArray(value: unknown, preferredKeys: string[]): Record<string, unknown>[] | null {
    if (Array.isArray(value)) {
      const objectRows = value.filter((item) => !!item && typeof item === 'object') as Record<string, unknown>[];
      return objectRows.length > 0 ? objectRows : null;
    }

    if (!value || typeof value !== 'object') {
      return null;
    }

    const payload = value as Record<string, unknown>;

    for (const key of preferredKeys) {
      const nested = this.findObjectArray(payload[key], preferredKeys);
      if (nested) {
        return nested;
      }
    }

    for (const key of Object.keys(payload)) {
      const nested = this.findObjectArray(payload[key], preferredKeys);
      if (nested) {
        return nested;
      }
    }

    return null;
  }

  private normalizeUser(raw: Record<string, unknown>): EmployeeUser | null {
    const id = Number(raw['id'] ?? 0);
    const roleId = Number(raw['role_id'] ?? 0);
    const name = raw['name'] ? String(raw['name']) : '';

    if (!id || !roleId || !name) {
      return null;
    }

    return {
      id,
      name,
      email: raw['email'] ? String(raw['email']) : undefined,
      employee_code: raw['employee_code'] ? String(raw['employee_code']) : undefined,
      role_id: roleId,
      role_name: this.resolveRoleName(roleId),
      manager_id: raw['manager_id'] ? Number(raw['manager_id']) : null,
      department: raw['department'] ? String(raw['department']) : null,
      is_active: raw['is_active'] === undefined || raw['is_active'] === null ? 1 : Number(raw['is_active'])
    };
  }

  private normalizeTeamRequest(raw: Record<string, unknown>): TeamRequestRow | null {
    const id = Number(raw['id'] ?? 0);
    if (!id) {
      return null;
    }

    return {
      id,
      title: raw['title'] ? String(raw['title']) : '-',
      description: raw['description'] ? String(raw['description']) : '-',
      request_type: raw['request_type'] ? String(raw['request_type']) : '-',
      leave_range: this.formatLeaveRange(raw['leave_from'], raw['leave_to'], raw['request_type']),
      status: raw['status'] ? String(raw['status']) : '-',
      requested_by_name: raw['requested_by_name'] ? String(raw['requested_by_name']) : `User ${raw['requested_by'] ?? '-'}`,
      requested_by_employee_code: raw['requested_by_employee_code'] ? String(raw['requested_by_employee_code']) : '-',
      requested_by_department: raw['requested_by_department'] ? String(raw['requested_by_department']) : '-'
    };
  }

  private normalizeMyRequest(raw: Record<string, unknown>): MyRequestRow | null {
    const id = Number(raw['id'] ?? 0);
    if (!id) {
      return null;
    }

    const approvedByName = raw['approver_name']
      ? String(raw['approver_name'])
      : (raw['approved_by_name']
        ? String(raw['approved_by_name'])
        : (raw['approved_by'] ? `User ${raw['approved_by']}` : '-'));

    return {
      id,
      title: raw['title'] ? String(raw['title']) : '-',
      description: raw['description'] ? String(raw['description']) : '-',
      request_type: raw['request_type'] ? String(raw['request_type']) : '-',
      leave_range: this.formatLeaveRange(raw['leave_from'], raw['leave_to'], raw['request_type']),
      status: raw['status'] ? String(raw['status']) : 'PENDING',
      manager_comment: raw['manager_comment'] ? String(raw['manager_comment']) : '-',
      approved_by_name: approvedByName
    };
  }

  private formatLeaveRange(leaveFrom: unknown, leaveTo: unknown, requestType: unknown): string {
    const type = String(requestType ?? '').toUpperCase();
    if (type !== 'LEAVE' || !leaveFrom || !leaveTo) {
      return '-';
    }

    const from = this.formatShortDate(leaveFrom);
    const to = this.formatShortDate(leaveTo);
    if (!from || !to) {
      return '-';
    }

    return `${from} - ${to}`;
  }

  private formatShortDate(value: unknown): string {
    const date = new Date(String(value));
    if (Number.isNaN(date.getTime())) {
      return '';
    }

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = String(date.getFullYear()).slice(-2);
    return `${day}/${month}/${year}`;
  }

  private detectStatusChanges(latestRows: MyRequestRow[]): void {
    const storageKey = `approval_my_request_status_${this.user.id}`;

    let previousMap: Record<string, string> = {};
    try {
      const raw = localStorage.getItem(storageKey);
      previousMap = raw ? JSON.parse(raw) as Record<string, string> : {};
    } catch {
      previousMap = {};
    }

    const currentMap: Record<string, string> = {};
    const changes: string[] = [];

    for (const request of latestRows) {
      const currentStatus = request.status.toUpperCase();
      currentMap[String(request.id)] = currentStatus;

      const previousStatus = previousMap[String(request.id)];
      const nowResolved = currentStatus === 'APPROVED' || currentStatus === 'REJECTED' || currentStatus === 'DISAPPROVED';
      const wasDifferent = previousStatus && previousStatus !== currentStatus;

      if (wasDifferent && nowResolved) {
        changes.push(`Request "${request.title}" was ${currentStatus.toLowerCase()}.`);
      }
    }

    try {
      localStorage.setItem(storageKey, JSON.stringify(currentMap));
    } catch {
      // Ignore storage failures.
    }

    if (changes.length > 0) {
      this.statusPopupMessages = changes;
      this.showStatusPopup = true;
    }
  }

  private resolveRoleName(roleId: number): string {
    switch (roleId) {
      case 1:
        return 'ADMIN';
      case 2:
        return 'LEADERSHIP';
      case 3:
        return 'MANAGER';
      case 4:
        return 'EMPLOYEE';
      default:
        return `ROLE_${roleId}`;
    }
  }
}
