import { FlowchartProjection } from './projection.js';
import { FlowchartEditor } from './editor.js';
import { FlowchartRuntime } from './runtime.js';

export const FlowchartPlugin = Object.freeze({
  projection: FlowchartProjection,
  editor: FlowchartEditor,
  runtime: FlowchartRuntime,
});

export {
  FlowchartProjection,
  FlowchartEditor,
  FlowchartRuntime,
};
