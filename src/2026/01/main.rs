use std::collections::HashMap;
use std::time::Instant;

fn main() {
    let started_at = Instant::now();
    let input = std::fs::read_to_string("src/2026/01/input.txt").expect("input.txt should exist");

    let mut counts: HashMap<i64, usize> = HashMap::new();
    let mut numbers: Vec<i64> = Vec::new();
    
    for line in input.lines().filter(|line| !line.is_empty()) {
        let number: i64 = line.trim().parse().expect("each line should be a number");
        let count = counts.entry(number).or_insert(0);
        if *count == 0 {
            numbers.push(number);
        }
        *count += 1;
    }

    let mut by_count = numbers.clone();
    by_count.sort_by(|a, b| counts[b].cmp(&counts[a]));
    let part1: i64 = by_count.iter().take(3).product();
    println!("Part 1: {part1}");

    by_count.sort_by(|a, b| counts[a].cmp(&counts[b]));
    let part2: i64 = by_count.iter().take(3).product();
    println!("Part 2: {part2}");

    println!("elapsed: {:?}", started_at.elapsed());
}
