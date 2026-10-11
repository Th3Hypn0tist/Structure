import { ProjectionRegistry } from '../core/projection_registry.js';
import { MindmapProjection } from './mindmap.js';
import { MatrixProjection } from './matrix.js';
import { RelationalSchemaProjection } from './relational_schema.js';
import { FlowchartProjection } from './flowchart.js';
import { TimelineProjection } from './timeline.js';

for (const projection of [
  MindmapProjection,
  MatrixProjection,
  RelationalSchemaProjection,
  FlowchartProjection,
  TimelineProjection,
]) ProjectionRegistry.register(projection);

export {
  ProjectionRegistry,
  MindmapProjection,
  MatrixProjection,
  RelationalSchemaProjection,
  FlowchartProjection,
  TimelineProjection,
};
