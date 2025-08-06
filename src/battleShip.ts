export type Coord = [number, number];
type Orientation = "Vertical" | "Horizontal";

export enum UnitType {
	water,
	PatrolBoat,
	Submarine,
	Destroyer,
	Battleship,
	Carrier,
}

export enum StrikeStatusCode {
	TARGET_DESTROYED,
	TARGET_HIT,
	TARGET_MISS,
	CELL_ALREADY_MARKED,
	FLEET_VANQUISHED,
}

export const SHIP_MASK = 15; // 1111 - 1st 4 bits for ship type (16 MAX)
export const HIT_FLAG = 16; // 10000 - 5th bit for hit flag
export const MISS_FLAG = 32; // 100000 - 6th bit for miss flag

export class Ship {
	type;
	maxHP;
	currentHP;

	constructor(type: number, hp: number) {
		this.type = type;
		this.maxHP = hp;
		this.currentHP = hp;
	}

	private isSunk() {
		return this.currentHP < 1;
	}

	takeDamage() {
		this.currentHP--;
		if (this.isSunk()) return StrikeStatusCode.TARGET_DESTROYED;
		return StrikeStatusCode.TARGET_HIT;
	}
}

export class Board {
	oceanGrid = [
		[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
		[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
		[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
		[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
		[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
		[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
		[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
		[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
		[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
		[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
	];
	targetingGrid = [
		[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
		[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
		[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
		[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
		[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
		[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
		[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
		[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
		[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
		[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
	];

	constructor() {}

	placeShip(position: Coord, ship: Ship, orientation: Orientation) {
		const [row, col] = position;

		if (!this.isWithinBounds(position, ship.type, orientation)) return false;

		for (let i = 0; i < ship.maxHP; i++) {
			const x = orientation === "Horizontal" ? row + i : row;
			const y = orientation === "Vertical" ? col + i : col;
			// check for ship overlap on entire length
			if (this.hasShipAt([x, y])) return false;
			// place ship
			this.oceanGrid[x][y] = ship.type;
		}
		return true;
	}

	markOceanHit([row, col]: Coord) {
		this.oceanGrid[row][col] |= HIT_FLAG;
	}
	markOceanMiss([row, col]: Coord) {
		this.oceanGrid[row][col] |= MISS_FLAG;
	}
	markTargetingHit([row, col]: Coord) {
		this.targetingGrid[row][col] |= HIT_FLAG;
	}
	markTargetingMiss([row, col]: Coord) {
		this.targetingGrid[row][col] |= MISS_FLAG;
	}

	isMarkedOnTargeting([row, col]: Coord, flag: number) {
		return this.targetingGrid[row][col] & flag;
	}

	isMarkedOnOcean([row, col]: Coord, flag: number) {
		return this.oceanGrid[row][col] & flag;
	}

	isCellMarked(cell: Coord) {
		if (
			this.isMarkedOnOcean(cell, HIT_FLAG) ||
			this.isMarkedOnOcean(cell, MISS_FLAG)
		)
			return true;
		else return false;
	}

	getShipTypeAt([row, col]: Coord) {
		return this.oceanGrid[row][col] & SHIP_MASK;
	}

	hasShipAt([row, col]: Coord) {
		return this.oceanGrid[row][col] !== UnitType.water;
	}

	private isWithinBounds(
		[row, col]: Coord,
		shipLength: number,
		orientation: Orientation,
	) {
		const endRow = orientation === "Horizontal" ? row + shipLength - 1 : row;
		const endCol = orientation === "Vertical" ? col + shipLength - 1 : col;
		if (
			!(row <= 9 && row >= 0 && col <= 9 && col >= 0) ||
			!(endRow <= 9 && endRow >= 0 && endCol <= 9 && endCol >= 0)
		)
			return false;
		return true;
	}
}

export class Player {
	name;
	board = new Board();
	fleet = new Map<UnitType, Ship>();

	constructor(name = "Player 1") {
		this.name = name;

		this.fleet.set(UnitType.PatrolBoat, new Ship(UnitType.PatrolBoat, 2));
		this.fleet.set(UnitType.Submarine, new Ship(UnitType.Submarine, 3));
		this.fleet.set(UnitType.Destroyer, new Ship(UnitType.Destroyer, 3));
		this.fleet.set(UnitType.Battleship, new Ship(UnitType.Battleship, 4));
		this.fleet.set(UnitType.Carrier, new Ship(UnitType.Carrier, 5));
	}

	getShip(shipType: UnitType): Ship {
		const ship = this.fleet.get(shipType);

		if (!ship) {
			throw new Error(
				`Ship ${shipType} not found in fleet - should never happen!`,
			);
		}
		return ship;
	}

	recordStrike(position: Coord, success: boolean) {
		success
			? this.board.markTargetingHit(position)
			: this.board.markTargetingMiss(position);
	}

	// TODO improve logic, to acommodate sifferent fleet sizes
	private isFleetVanquished() {
		let sunkShipCount = 0;
		this.fleet.forEach((ship) => {
			if (ship.currentHP === 0) sunkShipCount++;
		});
		return sunkShipCount === 5;
	}

	receiveStrike(position: Coord): StrikeStatusCode {
		if (this.board.isCellMarked(position))
			return StrikeStatusCode.CELL_ALREADY_MARKED;

		// if its HIT
		if (this.board.hasShipAt(position)) {
			// mark ocean
			this.board.markOceanHit(position);
			// take damage
			const type = this.board.getShipTypeAt(position);
			const code = this.getShip(type).takeDamage();

			// if ship is destroyed, check if its last
			if (code === StrikeStatusCode.TARGET_DESTROYED) {
				return this.isFleetVanquished()
					? StrikeStatusCode.FLEET_VANQUISHED
					: code;
			}
			return code;
		}

		// if its a MISS
		// mark ocean with MISS_FLAG
		this.board.markOceanMiss(position);
		return StrikeStatusCode.TARGET_MISS;
	}
}

export class GameEngine {
	attackingPlayer;
	defendingPlayer;
	lastSunkShip: null | UnitType = null;

	constructor(p1: string, p2: string) {
		this.attackingPlayer = new Player(p1);
		this.defendingPlayer = new Player(p2);
	}

	playOutTurn(target: Coord) {
		const result = this.defendingPlayer.receiveStrike(target);

		switch (result) {
			case StrikeStatusCode.TARGET_HIT:
				this.attackingPlayer.recordStrike(target, true);
				break;
			case StrikeStatusCode.TARGET_DESTROYED:
				this.attackingPlayer.recordStrike(target, true);
				this.lastSunkShip = this.defendingPlayer.board.getShipTypeAt(target);
				break;
			case StrikeStatusCode.FLEET_VANQUISHED:
				this.attackingPlayer.recordStrike(target, true);
				this.lastSunkShip = this.defendingPlayer.board.getShipTypeAt(target);
				break;
			case StrikeStatusCode.CELL_ALREADY_MARKED:
				break;
			default: // MISS
				this.attackingPlayer.recordStrike(target, false);
				break;
		}
		return result;
	}

	changeTurn() {
		const temp = this.attackingPlayer;
		this.attackingPlayer = this.defendingPlayer;
		this.defendingPlayer = temp;
	}
}
