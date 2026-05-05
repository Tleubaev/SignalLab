import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiInternalServerErrorResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { ListRunsQueryDto } from './dto/list-runs-query.dto';
import { RunScenarioDto } from './dto/run-scenario.dto';
import { type ScenarioResponse, ScenariosService } from './scenarios.service';

@ApiTags('scenarios')
@Controller('scenarios')
export class ScenariosController {
  constructor(private readonly scenarios: ScenariosService) {}

  @Post('run')
  @ApiOperation({ summary: 'Execute a scenario and emit observability signals' })
  @ApiOkResponse({
    schema: { example: { id: 'clxxxxxxxx', status: 'completed', duration: 128 } },
  })
  @ApiResponse({
    status: 418,
    description: 'Teapot easter egg',
    schema: { example: { signal: 42, message: "I'm a teapot" } },
  })
  @ApiBadRequestResponse({ description: 'Validation or business rule failure' })
  @ApiInternalServerErrorResponse({ description: 'Unexpected system failure' })
  async run(
    @Body() body: RunScenarioDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ScenarioResponse> {
    const result = await this.scenarios.run(body);
    response.status('signal' in result ? 418 : 200);
    return result;
  }

  @Get('runs')
  @ApiOperation({ summary: 'Get latest scenario runs' })
  @ApiOkResponse({
    schema: {
      example: [
        {
          id: 'clxxxxxxxx',
          type: 'success',
          status: 'completed',
          duration: 214,
          timestamp: '2026-04-14T18:00:00.000Z',
          name: 'Morning run',
        },
      ],
    },
  })
  async listRuns(@Query() query: ListRunsQueryDto): Promise<
    Array<{
      id: string;
      type: string;
      status: string;
      duration: number | null;
      timestamp: string;
      name?: string;
    }>
  > {
    return this.scenarios.listRecent(query.limit ?? 20);
  }
}
