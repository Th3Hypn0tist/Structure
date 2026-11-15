// Structure presentation policy. Canonical StructureTree remains in CW;
// its spatial representation is exclusively 3D. 2D remains available for
// other topologies, including Link views and explicit Entity inventories.
export const STRUCTURE_TREE_TOPOLOGY='structure_tree';

export function isStructureTree(topologyRef){
  return topologyRef===STRUCTURE_TREE_TOPOLOGY;
}
export function projectionDimensionality(topologyRef,requested){
  if(requested!=='2d'&&requested!=='3d')
    throw Error('Projection dimensionality must be 2d or 3d');
  return isStructureTree(topologyRef)?'3d':requested;
}
export function requireProjectionDimensionality(topologyRef,requested){
  const effective=projectionDimensionality(topologyRef,requested);
  if(effective!==requested)
    throw Error('StructureTree is 3D-only; choose a non-Tree topology for 2D');
  return effective;
}
export function webSvgTopology(topologyRef,{hasMembers=false}={}){
  // The standalone WebSVG surface cannot render StructureTree. Restoring
  // legacy WebSVG Tree state selects a normal non-Tree topology; it does not
  // materialize a second 2D representation of the canonical StructureTree.
  return isStructureTree(topologyRef)
    ?(hasMembers?'members':'model'):topologyRef;
}
