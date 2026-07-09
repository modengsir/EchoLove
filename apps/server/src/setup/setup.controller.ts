import { Body, Controller, Get, Post } from "@nestjs/common";
import { SetupCompleteDto } from "./dto/setup-complete.dto";
import { TestLlmDto } from "./dto/test-llm.dto";
import { SetupService } from "./setup.service";

@Controller("setup")
export class SetupController {
  constructor(private readonly setupService: SetupService) {}

  @Get("status")
  status() {
    return this.setupService.status();
  }

  @Post("test-llm")
  testLlm(@Body() dto: TestLlmDto) {
    return this.setupService.testLlm(dto);
  }

  @Post("complete")
  complete(@Body() dto: SetupCompleteDto) {
    return this.setupService.complete(dto);
  }
}
