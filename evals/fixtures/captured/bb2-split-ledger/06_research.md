# Research

## Research notes

Comparable products that already exist:
- Splitwise: The market-leading expense-sharing platform that tracks ongoing balances between friends and groups, offering debt simplification algorithms and multi-currency support, though heavily monetized with free tier restrictions.
- Tricount: A lightweight, link-based group trip expense tracker designed for fast logging without forcing users to create accounts or sign up.
- Splid / Spliit: Browser-first, local-friendly or open-source group splitters that rely on shared URLs or local storage with zero cloud dependencies or login requirements.

Long-established, widely used Python and Rust libraries for the domain's main jobs:
- Python:
  - NetworkX: Widely used for graph manipulation, modeling participants as nodes and transactions as directed edges to run flow and debt-simplification networks.
  - PuLP / Pyomo: Popular linear programming and optimization libraries used to model and solve exact minimum-transfer debt settlement problems.
- Rust:
  - petgraph: The standard graph data structure and algorithm library in Rust, ideal for handling participant nodes, debt edges, and traversal/simplification routines.
  - rust_decimal / num-rational: Essential libraries for precise financial arithmetic with fixed-precision decimals or integers to eliminate floating-point rounding errors during currency splits.

## Why Python

Python provides native arbitrary-precision integer arithmetic for penny calculations, built-in SQLite support, and straightforward micro-web servers like Bottle without external toolchains.

## Why each package

- `bottle`: Provides the lightweight local HTTP server and micro-routing framework without external build dependencies.
- `playwright`: Runs the click-through checks in a headless browser.
