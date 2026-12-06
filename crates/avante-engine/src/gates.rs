//! The boulevard hoops, in the engine.
//!
//! The time-trial contract is checked by the simulator every driving frame, so
//! the rule lives on both sides of the boundary. `gates.js` is the reference and
//! `smoke-avante` compares the two over a grid: the hoop that lights up is the
//! hoop that counted, whichever side counted it.

/// One hoop: a centre on the boulevard and the radius a car must come within.
#[derive(Clone, Copy, Debug)]
pub struct Gate {
    pub x: f32,
    pub z: f32,
    pub r: f32,
}

/// West, mid, east — the order the HUD reads. Bit `n` of a cleared mask is gate `n`.
pub const GATES: [Gate; 3] = [
    Gate { x: 4.6, z: 9.6, r: 1.3 },
    Gate { x: 10.2, z: 9.6, r: 1.3 },
    Gate { x: 14.0, z: 9.6, r: 1.3 },
];

/// The gate a position passes, ignoring the ones already cleared, or `-1`.
/// A gate is a hoop, not a wall: it has no collider.
pub fn gate_at(x: f32, z: f32, cleared: u32) -> i32 {
    if !x.is_finite() || !z.is_finite() {
        return -1;
    }
    for (index, gate) in GATES.iter().enumerate() {
        if cleared & (1 << index) != 0 {
            continue;
        }
        let dx = x - gate.x;
        let dz = z - gate.z;
        if (dx * dx + dz * dz).sqrt() <= gate.r {
            return index as i32;
        }
    }
    -1
}

/// How many hoops a mask has cleared, for the contract's progress bar.
pub fn gates_cleared(cleared: u32) -> u32 {
    (0..GATES.len())
        .filter(|index| cleared & (1 << index) != 0)
        .count() as u32
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_gate_is_passed_once_inside_its_hoop() {
        let gate = GATES[0];
        assert_eq!(gate_at(gate.x, gate.z, 0), 0);
        assert_eq!(gate_at(gate.x + gate.r - 0.01, gate.z, 0), 0);
        assert_eq!(gate_at(gate.x + gate.r + 0.1, gate.z, 0), -1);
        assert_eq!(gate_at(gate.x, gate.z, 1), -1, "a cleared hoop does not fire again");
        assert_eq!(gate_at(GATES[1].x, GATES[1].z, 1), 1);
        assert_eq!(gate_at(f32::NAN, 0.0, 0), -1);
    }

    #[test]
    fn a_mask_counts_and_caps_at_three() {
        assert_eq!(gates_cleared(0), 0);
        assert_eq!(gates_cleared(0b101), 2);
        assert_eq!(gates_cleared(0b111), 3);
        assert_eq!(gates_cleared(u32::MAX), 3);
    }
}
