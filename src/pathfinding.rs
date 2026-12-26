//! A* pathfinding on the tile grid, with path smoothing.

use std::cmp::Reverse;
use std::collections::BinaryHeap;

use bevy::prelude::*;

use crate::map::MapData;

const NEIGHBOURS: [(i32, i32, u32); 8] = [
    (1, 0, 10),
    (-1, 0, 10),
    (0, 1, 10),
    (0, -1, 10),
    (1, 1, 14),
    (1, -1, 14),
    (-1, 1, 14),
    (-1, -1, 14),
];

/// Extra cost of clambering over a sandbag tile: a detour up to about five
/// tiles longer is taken instead.
const SANDBAG_COST: u32 = 50;

/// Give up searching after this many tiles, so a bad order can't freeze the game.
const MAX_EXPANSIONS: usize = 250_000;

fn octile(a: IVec2, b: IVec2) -> u32 {
    let d = (a - b).abs();
    let (lo, hi) = (d.x.min(d.y) as u32, d.x.max(d.y) as u32);
    14 * lo + 10 * (hi - lo)
}

/// Shortest walkable tile path from start to goal (both included).
pub fn find_path(map: &MapData, start: IVec2, goal: IVec2) -> Option<Vec<IVec2>> {
    if !map.walkable(goal) {
        return None;
    }
    if start == goal {
        return Some(vec![goal]);
    }
    let n = map.size * map.size;
    let mut cost = vec![u32::MAX; n];
    let mut came_from = vec![u32::MAX; n];
    let mut open = BinaryHeap::new();

    cost[map.idx(start)] = 0;
    open.push(Reverse((octile(start, goal), 0u32, start.x, start.y)));

    let mut expansions = 0;
    while let Some(Reverse((_, g, x, z))) = open.pop() {
        let cur = IVec2::new(x, z);
        if cur == goal {
            // Walk back to the start.
            let mut path = vec![goal];
            let mut i = map.idx(goal);
            while came_from[i] != u32::MAX {
                i = came_from[i] as usize;
                path.push(IVec2::new((i % map.size) as i32, (i / map.size) as i32));
            }
            path.reverse();
            return Some(path);
        }
        if g > cost[map.idx(cur)] {
            continue; // stale entry
        }
        expansions += 1;
        if expansions > MAX_EXPANSIONS {
            return None;
        }
        for (dx, dz, step) in NEIGHBOURS {
            let next = cur + IVec2::new(dx, dz);
            if !map.can_step(cur, next) {
                continue;
            }
            // No cutting corners past trees or cliffs: a diagonal step must
            // also be walkable round either side (the same rule straight-line
            // movement uses, see `segment_clear`).
            if dx != 0 && dz != 0 {
                let side_x = cur + IVec2::new(dx, 0);
                let side_z = cur + IVec2::new(0, dz);
                if !(map.can_step(cur, side_x)
                    && map.can_step(cur, side_z)
                    && map.can_step(side_x, next)
                    && map.can_step(side_z, next))
                {
                    continue;
                }
            }
            let ng = g + step + if map.is_sandbag(next) { SANDBAG_COST } else { 0 };
            let ni = map.idx(next);
            if ng < cost[ni] {
                cost[ni] = ng;
                came_from[ni] = map.idx(cur) as u32;
                open.push(Reverse((ng + octile(next, goal), ng, next.x, next.y)));
            }
        }
    }
    None
}

/// The closest walkable tile to `t`, searching outward up to `radius` tiles.
pub fn nearest_walkable(map: &MapData, t: IVec2, radius: i32) -> Option<IVec2> {
    if map.walkable(t) {
        return Some(t);
    }
    let mut best: Option<(IVec2, i32)> = None;
    for dz in -radius..=radius {
        for dx in -radius..=radius {
            let c = t + IVec2::new(dx, dz);
            let d = dx * dx + dz * dz;
            if map.walkable(c) && best.is_none_or(|(_, bd)| d < bd) {
                best = Some((c, d));
            }
        }
    }
    best.map(|(c, _)| c)
}

/// Can a unit walk in a straight line from `from` to `to` (world x/z)?
///
/// Visits every tile the line passes through, in order, and checks each
/// crossing is a legal step (no cliffs, no trees). Where the line passes
/// exactly through a tile corner, both tiles beside the corner must be
/// steppable too, the same rule A* uses for diagonal moves. Without that, a
/// unit cutting a corner of the plateau would pop up onto it for a moment.
pub fn segment_clear(map: &MapData, from: Vec2, to: Vec2) -> bool {
    segment_with(map, from, to, |a, b| map.can_step(a, b))
}

/// `segment_clear` that won't go over sandbags.
pub fn segment_clear_of_bags(map: &MapData, from: Vec2, to: Vec2) -> bool {
    segment_with(map, from, to, |a, b| map.can_step_clear(a, b))
}

fn segment_with(map: &MapData, from: Vec2, to: Vec2, can_step: impl Fn(IVec2, IVec2) -> bool) -> bool {
    let mut cur = IVec2::new(from.x.floor() as i32, from.y.floor() as i32);
    let end = IVec2::new(to.x.floor() as i32, to.y.floor() as i32);
    if !map.in_bounds(cur) || !map.in_bounds(end) {
        return false;
    }
    let d = to - from;
    let step = IVec2::new(d.x.signum() as i32, d.y.signum() as i32);
    // Distance along the line (0..1) to the next vertical / horizontal grid line.
    let next_edge = |p: f32, c: i32, s: i32| if s > 0 { (c + 1) as f32 - p } else { p - c as f32 };
    let mut t_max_x = if d.x != 0.0 { next_edge(from.x, cur.x, step.x) / d.x.abs() } else { f32::INFINITY };
    let mut t_max_z = if d.y != 0.0 { next_edge(from.y, cur.y, step.y) / d.y.abs() } else { f32::INFINITY };
    let t_dx = if d.x != 0.0 { 1.0 / d.x.abs() } else { f32::INFINITY };
    let t_dz = if d.y != 0.0 { 1.0 / d.y.abs() } else { f32::INFINITY };
    // Bounded: a line can't cross more grid lines than this.
    let max_steps = (d.x.abs() + d.y.abs()).ceil() as i32 + 2;
    for _ in 0..max_steps {
        if cur == end {
            return true;
        }
        const EPS: f32 = 1e-4;
        if (t_max_x - t_max_z).abs() < EPS {
            // Through a corner: diagonal step, both side tiles must be passable.
            let nx = cur + IVec2::new(step.x, 0);
            let nz = cur + IVec2::new(0, step.y);
            let diag = cur + step;
            if !(can_step(cur, nx) && can_step(cur, nz) && can_step(nx, diag) && can_step(nz, diag)) {
                return false;
            }
            cur = diag;
            t_max_x += t_dx;
            t_max_z += t_dz;
        } else if t_max_x < t_max_z {
            let next = cur + IVec2::new(step.x, 0);
            if !can_step(cur, next) {
                return false;
            }
            cur = next;
            t_max_x += t_dx;
        } else {
            let next = cur + IVec2::new(0, step.y);
            if !can_step(cur, next) {
                return false;
            }
            cur = next;
            t_max_z += t_dz;
        }
        if t_max_x > 1.0 + EPS && t_max_z > 1.0 + EPS && cur != end {
            // Floating point drift: we've run past the end of the segment.
            return false;
        }
    }
    cur == end
}

/// Can a unit walk in a straight line between two tile centres?
/// Checks three parallel lines so a unit's body doesn't clip trees or cliff corners.
fn line_clear(map: &MapData, a: IVec2, b: IVec2) -> bool {
    let pa = a.as_vec2() + 0.5;
    let pb = b.as_vec2() + 0.5;
    let d = pb - pa;
    let len = d.length();
    if len < 1e-3 {
        return true;
    }
    let side = Vec2::new(-d.y, d.x) / len * 0.3;
    [Vec2::ZERO, side, -side]
        .into_iter()
        .all(|offset| segment_clear_of_bags(map, pa + offset, pb + offset))
}

/// Drop waypoints that can be skipped by walking straight.
pub fn smooth(map: &MapData, path: &[IVec2]) -> Vec<IVec2> {
    if path.len() <= 2 {
        return path.to_vec();
    }
    let mut out = vec![path[0]];
    let mut anchor = 0;
    let mut i = 2;
    while i < path.len() {
        if !line_clear(map, path[anchor], path[i]) {
            anchor = i - 1;
            out.push(path[anchor]);
        }
        i += 1;
    }
    out.push(*path.last().unwrap());
    out
}


#[cfg(test)]
mod tests {
    use super::*;
    use crate::map::Ground;

    /// A 6x6 flat map with one raised tile at (2, 2).
    fn bump_map() -> MapData {
        let mut map = MapData::new(6);
        let i = map.idx(IVec2::new(2, 2));
        map.heights[i] = 5.0;
        map.ground[i] = Ground::Plateau;
        map
    }

    #[test]
    fn straight_lines_respect_cliffs() {
        let map = bump_map();
        // Straight through the raised tile: blocked.
        assert!(!segment_clear(&map, Vec2::new(0.5, 2.5), Vec2::new(4.5, 2.5)));
        // Clipping just its corner: blocked.
        assert!(!segment_clear(&map, Vec2::new(1.5, 3.9), Vec2::new(3.9, 1.5)));
        // Exactly through its corner point (2, 2): blocked, one side tile is the cliff.
        assert!(!segment_clear(&map, Vec2::new(1.2, 2.8), Vec2::new(2.8, 1.2)));
        // Well clear of it: fine.
        assert!(segment_clear(&map, Vec2::new(0.5, 0.5), Vec2::new(5.5, 0.5)));
        assert!(segment_clear(&map, Vec2::new(0.5, 4.5), Vec2::new(4.5, 4.5)));
    }

    #[test]
    fn smoothed_paths_never_cross_a_cliff() {
        let map = bump_map();
        let path = find_path(&map, IVec2::new(0, 4), IVec2::new(4, 0)).unwrap();
        let smooth = smooth(&map, &path);
        for w in smooth.windows(2) {
            assert!(segment_clear(&map, w[0].as_vec2() + 0.5, w[1].as_vec2() + 0.5), "{w:?}");
        }
    }
}
