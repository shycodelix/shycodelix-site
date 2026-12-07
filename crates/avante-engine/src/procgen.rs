//! Deterministic procedural districts.
//!
//! The Rust twin of `packages/avante-engine/src/procgen.js`. Same seed, same
//! chunk, same streets — asserted by vectors taken from the JavaScript
//! implementation, so the two cannot drift apart quietly.
//!
//! A chunk is a pure function of `(seed, cx, cz)`: no clock, no OS entropy, no
//! iteration order that depends on allocation. That is what lets a world be
//! streamed, shared by URL and tested without a renderer.

/// Cells per chunk side.
pub const CHUNK_SIZE: i32 = 16;

/// The four zoning archetypes.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Zone {
    Beach,
    Downtown,
    Port,
    Keys,
}

impl Zone {
    pub fn id(self) -> &'static str {
        match self {
            Zone::Beach => "beach",
            Zone::Downtown => "downtown",
            Zone::Port => "port",
            Zone::Keys => "keys",
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            Zone::Beach => "Bayshore Beachfront",
            Zone::Downtown => "Downtown Neon",
            Zone::Port => "Industrial Docks",
            Zone::Keys => "Causeway Keys",
        }
    }

    /// Base height and spread, matching the JavaScript style table.
    pub fn heights(self) -> (i32, i32) {
        match self {
            Zone::Beach => (2, 4),
            Zone::Downtown => (6, 14),
            Zone::Port => (3, 5),
            Zone::Keys => (1, 3),
        }
    }

    /// A stable index for the ABI: the JavaScript side has names, the boundary
    /// has numbers.
    pub fn index(self) -> i32 {
        match self {
            Zone::Beach => 0,
            Zone::Downtown => 1,
            Zone::Port => 2,
            Zone::Keys => 3,
        }
    }

    pub fn density(self) -> (u32, u32, u32) {
        // (palms, traffic lanes, pedestrians)
        match self {
            Zone::Beach => (5, 2, 4),
            Zone::Downtown => (1, 3, 6),
            Zone::Port => (0, 2, 2),
            Zone::Keys => (3, 1, 2),
        }
    }
}

/// One building footprint.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Block {
    pub x: i32,
    pub z: i32,
    pub w: i32,
    pub d: i32,
    pub height: i32,
}

/// A generated chunk: what a renderer or a runtime needs, and nothing else.
#[derive(Clone, Debug, PartialEq)]
pub struct Chunk {
    pub cx: i32,
    pub cz: i32,
    pub zone: Zone,
    pub blocks: Vec<Block>,
    pub palms: u32,
    pub traffic: u32,
    pub peds: u32,
}

/// Mulberry32, bit for bit the same generator the JavaScript package uses.
pub struct Mulberry32 {
    state: u32,
}

impl Mulberry32 {
    pub fn new(seed: u32) -> Self {
        Mulberry32 { state: seed }
    }

    /// Returns the same double the JavaScript generator returns. An `f32` here
    /// would lose the low bits and drift the two implementations apart at the
    /// first bucket boundary.
    pub fn next_f64(&mut self) -> f64 {
        self.state = self.state.wrapping_add(0x6d2b_79f5);
        let mut t = self.state;
        t = (t ^ (t >> 15)).wrapping_mul(t | 1);
        t ^= t.wrapping_add((t ^ (t >> 7)).wrapping_mul(t | 61));
        ((t ^ (t >> 14)) as f64) / 4_294_967_296.0
    }

    /// Integer in `[min, max]`, from one sample.
    pub fn between(&mut self, min: i32, max: i32) -> i32 {
        let span = (max - min + 1).max(1) as f64;
        min + (self.next_f64() * span) as i32
    }
}

/// FNV-style mix of a seed and two chunk coordinates.
pub fn chunk_hash(seed: u32, cx: i32, cz: i32) -> u32 {
    let mut hash = 2_166_136_261u32 ^ seed;
    hash = (hash ^ (cx as u32)).wrapping_mul(16_777_619);
    hash = (hash ^ (cz as u32)).wrapping_mul(16_777_619);
    hash
}

/// The zone a chunk belongs to, in distance rings with a deterministic jitter.
pub fn zone_at(seed: u32, cx: i32, cz: i32) -> Zone {
    let mut rng = Mulberry32::new(chunk_hash(seed, cx, cz));
    let jitter = rng.next_f64();
    let distance = ((cx * cx + cz * cz) as f32).sqrt();
    if distance <= 1.4 {
        if jitter < 0.82 { Zone::Downtown } else { Zone::Beach }
    } else if distance <= 3.2 {
        if jitter < 0.42 { Zone::Beach } else if jitter < 0.78 { Zone::Downtown } else { Zone::Port }
    } else if jitter < 0.55 {
        Zone::Keys
    } else {
        Zone::Port
    }
}

/// One chunk, as data. Same inputs, same output — always.
pub fn generate_chunk(seed: u32, cx: i32, cz: i32) -> Chunk {
    let zone = zone_at(seed, cx, cz);
    let (base, spread) = zone.heights();
    let (palms_base, traffic, peds) = zone.density();
    let mut rng = Mulberry32::new(chunk_hash(seed, cx, cz));
    let origin_x = cx * CHUNK_SIZE;
    let origin_z = cz * CHUNK_SIZE;

    let count = rng.between(4, 6);
    let mut blocks = Vec::with_capacity(count as usize);
    for _ in 0..count {
        let w = rng.between(2, 4);
        let d = rng.between(2, 4);
        let x = origin_x + rng.between(1, CHUNK_SIZE - 1 - w);
        let z = origin_z + rng.between(1, CHUNK_SIZE - 1 - d);
        let height = base + rng.between(0, spread);
        // The JavaScript block also draws a kind index and a lit factor; the
        // Rust struct does not need them, but the stream has to stay in step or
        // every later height drifts.
        let _kind = rng.between(0, 2);
        let _lit = rng.next_f64();
        blocks.push(Block { x, z, w, d, height });
    }

    let palms = palms_base + rng.between(0, 2) as u32;

    Chunk { cx, cz, zone, blocks, palms, traffic, peds }
}

/// A square ring of chunks around a centre, nearest first.
pub fn generate_around(seed: u32, cx: i32, cz: i32, radius: i32) -> Vec<Chunk> {
    let mut chunks = Vec::new();
    for dz in -radius..=radius {
        for dx in -radius..=radius {
            chunks.push(generate_chunk(seed, cx + dx, cz + dz));
        }
    }
    chunks.sort_by(|a, b| {
        let da = (a.cx - cx).pow(2) + (a.cz - cz).pow(2);
        let db = (b.cx - cx).pow(2) + (b.cz - cz).pow(2);
        da.cmp(&db).then_with(|| a.zone.id().cmp(b.zone.id()))
    });
    chunks
}

/// The chunks whose footprint is within `radius` of a world position. The twin
/// of `generateNear` in JavaScript, including the edge distance: a chunk the
/// circle merely clips still counts.
pub fn generate_near(seed: u32, x: f32, z: f32, radius: f32) -> Vec<Chunk> {
    let cx = (x / CHUNK_SIZE as f32).floor() as i32;
    let cz = (z / CHUNK_SIZE as f32).floor() as i32;
    let reach = ((radius / CHUNK_SIZE as f32).ceil() as i32).max(1);
    let mut out = Vec::new();
    for dz in -reach..=reach {
        for dx in -reach..=reach {
            let chunk = generate_chunk(seed, cx + dx, cz + dz);
            let left = (chunk.cx * CHUNK_SIZE) as f32;
            let top = (chunk.cz * CHUNK_SIZE) as f32;
            let nx = x.clamp(left, left + CHUNK_SIZE as f32);
            let nz = z.clamp(top, top + CHUNK_SIZE as f32);
            if ((nx - x).powi(2) + (nz - z).powi(2)).sqrt() <= radius {
                out.push(chunk);
            }
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Taken from the JavaScript implementation, so parity is a test and not a
    /// hope: `generateChunk({ seed: 0x8a17c0de, cx: 0, cz: 0 })`.
    const BAYSHORE: u32 = 0x8a17_c0de;

    #[test]
    fn the_hash_matches_the_javascript_side() {
        assert_eq!(chunk_hash(BAYSHORE, 0, 0), 2_923_302_419);
    }

    #[test]
    fn a_near_ring_matches_the_javascript_count() {
        // `generateNear({ seed: 'bayshore', x: 0, z: 0, radius: 8 })` → four
        // chunks, the ones that meet at the origin. A larger radius always adds.
        assert_eq!(generate_near(BAYSHORE, 0.0, 0.0, 8.0).len(), 4);
        let wide = generate_near(BAYSHORE, 0.0, 0.0, 40.0);
        assert!(wide.len() > 4);
        for chunk in &wide {
            let left = (chunk.cx * CHUNK_SIZE) as f32;
            let top = (chunk.cz * CHUNK_SIZE) as f32;
            let nx = 0.0f32.clamp(left, left + CHUNK_SIZE as f32);
            let nz = 0.0f32.clamp(top, top + CHUNK_SIZE as f32);
            assert!((nx * nx + nz * nz).sqrt() <= 40.0);
        }
    }

    #[test]
    fn the_same_chunk_is_the_same_chunk() {
        assert_eq!(generate_chunk(BAYSHORE, 3, -2), generate_chunk(BAYSHORE, 3, -2));
        assert_ne!(generate_chunk(BAYSHORE, 3, -2), generate_chunk(BAYSHORE, 3, -1));
    }

    #[test]
    fn a_known_chunk_matches_the_javascript_vector() {
        let chunk = generate_chunk(BAYSHORE, 0, 0);
        assert_eq!(chunk.zone, Zone::Beach);
        assert_eq!(chunk.blocks.len(), 6);
        let heights: Vec<i32> = chunk.blocks.iter().map(|block| block.height).collect();
        assert_eq!(heights, vec![3, 3, 2, 6, 6, 4]);
        assert_eq!(chunk.palms, 6);
        assert_eq!(chunk.traffic, 2);
        assert_eq!(chunk.peds, 4);
    }

    #[test]
    fn a_second_vector_matches_too() {
        let chunk = generate_chunk(BAYSHORE, 1, -2);
        assert_eq!(chunk.zone, Zone::Beach);
        assert_eq!(chunk.blocks.len(), 4);
        let heights: Vec<i32> = chunk.blocks.iter().map(|block| block.height).collect();
        assert_eq!(heights, vec![4, 5, 4, 4]);
        assert_eq!(chunk.palms, 7);
    }

    #[test]
    fn the_generator_is_a_function_not_a_stream() {
        // Asking for a far chunk first must not change a near one.
        let _ = generate_chunk(BAYSHORE, 40, -40);
        let first = generate_chunk(BAYSHORE, 0, 0);
        let _ = generate_chunk(BAYSHORE, -8, 2);
        assert_eq!(first, generate_chunk(BAYSHORE, 0, 0));
    }

    #[test]
    fn every_block_sits_inside_its_chunk() {
        for cx in -3..=3 {
            for cz in -3..=3 {
                let chunk = generate_chunk(BAYSHORE, cx, cz);
                for block in &chunk.blocks {
                    assert!(block.x >= cx * CHUNK_SIZE && block.x + block.w <= cx * CHUNK_SIZE + CHUNK_SIZE);
                    assert!(block.z >= cz * CHUNK_SIZE && block.z + block.d <= cz * CHUNK_SIZE + CHUNK_SIZE);
                }
            }
        }
    }

    #[test]
    fn a_ring_is_ordered_nearest_first() {
        let chunks = generate_around(BAYSHORE, 0, 0, 1);
        assert_eq!(chunks.len(), 9);
        assert_eq!((chunks[0].cx, chunks[0].cz), (0, 0));
        let last = chunks.last().unwrap();
        assert_eq!(last.cx.abs() + last.cz.abs(), 2);
    }

    #[test]
    fn the_centre_of_the_default_seed_is_downtown_or_beach() {
        // Rings are a promise, not a lottery: the middle must be urban.
        for (cx, cz) in [(0, 0), (1, 0), (0, -1), (-1, 0), (0, 1)] {
            let zone = zone_at(BAYSHORE, cx, cz);
            assert!(matches!(zone, Zone::Downtown | Zone::Beach), "{cx},{cz} was {:?}", zone);
        }
    }
}
