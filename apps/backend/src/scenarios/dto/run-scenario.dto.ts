import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MinLength } from 'class-validator';
import { scenarioTypes, type ScenarioType } from '../types/scenario-type';

export class RunScenarioDto {
  @ApiProperty({
    enum: scenarioTypes,
    example: 'success',
  })
  @IsIn(scenarioTypes)
  type!: ScenarioType;

  @ApiPropertyOptional({ example: 'Morning run' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;
}
