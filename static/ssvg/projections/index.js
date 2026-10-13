import { ProjectionRegistry } from '../core/projection_registry.js';
import { MindmapProjection } from './mindmap/index.js';
import { MatrixProjection } from './matrix.js';
import { SchemaProjection } from './schema.js';
import { FlowchartPlugin, FlowchartProjection } from './flowchart/index.js';
import { TimelineProjection } from './timeline.js';

for (const projection of [
  MindmapProjection,
  MatrixProjection,
  SchemaProjection,
  TimelineProjection,
]) ProjectionRegistry.register(projection);

ProjectionRegistry.registerPlugin(FlowchartPlugin);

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
