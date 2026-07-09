import { Controller, Get, Headers, Query } from "@nestjs/common";
import { AdminService } from "./admin.service";

@Controller("admin")
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get("dashboard")
  dashboard(@Headers("x-admin-password") headerPassword?: string, @Query("password") queryPassword?: string) {
    return this.adminService.dashboard(headerPassword || queryPassword || "");
  }
}
