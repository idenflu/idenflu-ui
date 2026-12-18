export type Size = 'sm' | 'md' | 'lg';
export type Alignment = 'start' | 'center' | 'end';
type PlacementSide = 'top' | 'bottom' | 'left' | 'right';
/**
 * Side of the anchor where a floating element opens, optionally aligned to the
 * anchor's start or end edge. Each component accepts the placements it supports.
 */
export type Placement = PlacementSide | `${PlacementSide}-start` | `${PlacementSide}-end`;
