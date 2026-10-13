import { ProjectionRegistry } from '../core/projection_registry.js';
import { MindmapProjection } from './mindmap.js';
import { MatrixProjection } from './matrix.js';
import { SchemaProjection } from './schema.js';
import { FlowchartProjection } from './flowchart/index.js';
import { TimelineProjection } from './timeline.js';

for (const projection of [
  MindmapProjection,
  MatrixProjection,
  SchemaProjection,
  FlowchartProjection,
  TimelineProjection,
]) ProjectionRegistry.register(projection);

ProjectionRegistry.registerAlias('relational_schema', 'schema');

export {
  ProjectionRegistry,
  MindmapProjection,
  MatrixProjection,
  SchemaProjection,
  SchemaProjection as RelationalSchemaProjection,
  FlowchartProjection,
  TimelineProjection,
};
