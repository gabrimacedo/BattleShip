// BATTLESHIP GAME
// rules:
// 4 grids, 2 for each player, usually 10x10
// grid represented by a letter and a number [a-j][0-9]
// on one grid, player arranjes his SHIPS
// on the second, he MARKS his SHOTS
// BEFORE play beings, each player arranges ships on their MAIN GRID, horitontally or verticall
// ships can be of varying sizes, shiips CANNOT overlap
//
// ======== DATA =======
// board is a 2d matrix, 4 total
// cell is [i][j]
// ships are of 2-5 size, horizontal or vertical
// player has 2 boards, 5 ships, name, score

import { it, describe, expect, beforeEach, spyOn } from "bun:test";

import {
	HIT_FLAG,
	MISS_FLAG,
	Board,
	Player,
	Ship,
	StrikeStatusCode,
	UnitType,
	Coord,
	GameEngine,
} from "./battleShip";

describe("Ship", () => {
	let ship: Ship;
	beforeEach(() => (ship = new Ship(UnitType.Battleship, 4)));

	it("Should take damage when hit", () => {
		// arrange
		const initHP = ship.currentHP;
		// act
		ship.takeDamage();
		// assert
		expect(ship.currentHP).toBe(initHP - 1);
	});
	it("Should Sink if HP reaches 0", () => {
		// arrange
		ship.currentHP = 1;
		// assert
		expect(ship.takeDamage()).toBe(StrikeStatusCode.TARGET_DESTROYED);
	});
});

describe("Board", () => {
	let board: Board;
	let patrol: Ship;
	let destroyer: Ship;
	beforeEach(() => {
		board = new Board();
		patrol = new Ship(UnitType.PatrolBoat, 2);
		destroyer = new Ship(UnitType.Destroyer, 3);
	});

	describe("placeShip", () => {
		it("Should place ships on empty cells", () => {
			// arrange
			const position = [2, 2] as Coord;
			// act
			board.placeShip(position, patrol, "Vertical");
			// assert
			expect(board.hasShipAt(position)).toBeTrue();
		});

		describe("Ship placement bounds", () => {
			it("Should NOT place ship out of bounds", () => {
				// arrange
				const position = [10, 10] as Coord;
				// act
				const placementAttempt = board.placeShip(position, patrol, "Vertical");
				// assert
				expect(placementAttempt).toBeFalse();
			});
			it("Should reject extending past boundary", () => {
				// arrange
				const carrier = new Ship(UnitType.Carrier, 5);
				// act
				const placementAttempt = board.placeShip([6, 2], carrier, "Horizontal");
				// assert
				expect(placementAttempt).toBeFalse();
			});
		});

		it("Should NOT place ship on ocuppied or overlapping cell", () => {
			// arrange
			const patrolPosition = [4, 4] as Coord;
			const destroyerPosition = [5, 2] as Coord;
			board.placeShip(patrolPosition, patrol, "Horizontal");
			// act
			const placementAttempt = board.placeShip(
				destroyerPosition,
				destroyer,
				"Vertical",
			);
			// assert
			expect(placementAttempt).toBeFalse();
		});
	});

	describe("hasShipAt", () => {
		it("Should return true if ship exists at coordinate", () => {
			// arrange
			const [row, col] = [4, 5] as Coord;
			board.placeShip([row, col], patrol, "Vertical");
			// act
			const hasShip = board.hasShipAt([row, col]);
			// assert
			expect(hasShip).toBeTrue();
		});
		it("Should return false for empty cells", () => {
			// arrange
			const [row, col] = [4, 5] as Coord;
			// act
			const hasShip = board.hasShipAt([row, col]);
			// assert
			expect(hasShip).toBeFalse();
		});
		it("Should return true for marked ship cells", () => {
			// arrange
			const [row, col] = [4, 5] as Coord;
			board.placeShip([row, col], patrol, "Vertical");
			board.markOceanHit([row, col]);
			// act
			const hasShip = board.hasShipAt([row, col]);
			// assert
			expect(hasShip).toBeTrue();
		});
	});

	describe("getShipTypeAt", () => {
		it("Should return the correct ship type at coordinate", () => {
			// arrange
			const [row, col] = [4, 5] as Coord;
			board.placeShip([row, col], patrol, "Vertical");
			// act
			const shipType = board.getShipTypeAt([row, col]);
			// assert
			expect(shipType).toBe(patrol.type);
		});
		it("Should return 'Water' if no ship at coordinate", () => {
			// arrange
			const [row, col] = [4, 5] as Coord;
			// act
			const shipType = board.getShipTypeAt([row, col]);
			// assert
			expect(shipType).toBe(UnitType.water);
		});
		it("Should return correct type even when cell is marked", () => {
			// arrange
			const [row, col] = [4, 5] as Coord;
			const [row2, col2] = [1, 1] as Coord;
			board.placeShip([row, col], patrol, "Vertical");
			board.markOceanMiss([row, col]);
			board.placeShip([row2, col2], destroyer, "Horizontal");
			board.markOceanHit([row, col]);
			// act
			const patrolType = board.getShipTypeAt([row, col]);
			const destroyerType = board.getShipTypeAt([row2, col2]);
			// assert
			expect(patrolType).toBe(UnitType.PatrolBoat);
			expect(destroyerType).toBe(UnitType.Destroyer);
		});
	});

	describe("Place Marks", () => {
		it("Should place a 'Hit' flag on ocean when sucessfull strike occurs", () => {
			// ararnge
			const target = [3, 3] as Coord;
			// act
			board.markOceanHit(target);
			// assert
			expect(board.oceanGrid[target[0]][target[1]] & HIT_FLAG).toBeTruthy();
		});
		it("Should place a 'Miss' flag on ocean when Unsucessfull strike occurs", () => {
			// ararnge
			const target = [3, 3] as Coord;
			// act
			board.markOceanMiss(target);
			// assert
			expect(board.oceanGrid[target[0]][target[1]] & MISS_FLAG).toBeTruthy();
		});
		it("Should place a 'Hit' flag on Targeting grid when sucessfull strike occurs", () => {
			// ararnge
			const target = [3, 3] as Coord;
			// act
			board.markTargetingHit(target);
			// assert
			expect(board.targetingGrid[target[0]][target[1]] & HIT_FLAG).toBeTruthy();
		});
		it("Should place a 'Miss' flag on Targeting grid when Unsucessfull strike occurs", () => {
			// ararnge
			const target = [3, 3] as Coord;
			// act
			board.markTargetingMiss(target);
			// assert
			expect(
				board.targetingGrid[target[0]][target[1]] & MISS_FLAG,
			).toBeTruthy();
		});
	});

	describe("isCellMarked", () => {
		it("Should return true if cell is marked", () => {
			// arrange
			board.markOceanHit([2, 2]);
			// act
			const isMarked = board.isCellMarked([2, 2]);
			// assert
			expect(isMarked).toBeTrue();
			expect(board.isCellMarked([6, 8])).toBeFalse();
		});
	});

	describe("isMarkedOnTargeting", () => {
		it("Should be truthy if targetting cell is marked with passed flag", () => {
			// arrange
			board.markTargetingHit([2, 2]);
			board.markTargetingMiss([3, 8]);
			// assert
			expect(board.isMarkedOnTargeting([2, 2], HIT_FLAG)).toBeTruthy();
			expect(board.isMarkedOnTargeting([2, 2], MISS_FLAG)).toBeFalsy();
			expect(board.isMarkedOnTargeting([3, 8], MISS_FLAG)).toBeTruthy();
		});
	});

	describe("isMarkedOnOcean", () => {
		it("should be truthy if targetting cell is marked with passed flag", () => {
			// arrange
			board.markOceanHit([2, 2]);
			board.markOceanMiss([3, 8]);
			// assert
			expect(board.isMarkedOnOcean([2, 2], HIT_FLAG)).toBeTruthy();
			expect(board.isMarkedOnOcean([2, 2], MISS_FLAG)).toBeFalsy();
			expect(board.isMarkedOnOcean([3, 8], MISS_FLAG)).toBeTruthy();
		});
	});
});

describe("Player", () => {
	let playah: Player;
	beforeEach(() => {
		playah = new Player("Testing player");
	});

	it("Should have 2 10x10 grids", () => {
		// arrange
		const ocean = playah.board.oceanGrid;
		const targettingGrid = playah.board.targetingGrid;
		// assert
		expect(ocean.length).toBe(10);
		expect(targettingGrid.length).toBe(10);
	});
	it("Should have a fleet of 5 ships, one of each type", () => {
		// arrange
		// assert
		expect(playah.fleet.size).toBe(5);
	});

	describe("getShip(type)", () => {
		it("Should return ship of specified type", () => {
			// act
			const ship = playah.getShip(UnitType.Submarine);
			// assert
			expect(ship).toBeInstanceOf(Ship);
			expect(ship.type).toBe(UnitType.Submarine);
		});
	});

	describe("recordStrike", () => {
		it("Should update targetingGrid with HIT_FLAG if sucessfull strike", () => {
			// arrange
			const [row, col] = [2, 2] as Coord;
			const board = playah.board;
			// act
			playah.recordStrike([row, col], true);
			// assert
			expect(board.isMarkedOnTargeting([row, col], HIT_FLAG)).toBeTruthy();
		});
		it("Should update targetingGrid with MISS_FLAG if missed strike", () => {
			// arrange
			const [row, col] = [2, 2] as Coord;
			const board = playah.board;
			// act
			playah.recordStrike([row, col], false);
			// assert
			expect(board.isMarkedOnTargeting([row, col], MISS_FLAG)).toBeTruthy();
		});
	});

	describe("receiveStrike", () => {
		// arrange
		beforeEach(() => {
			playah.board.placeShip(
				[4, 7],
				playah.getShip(UnitType.PatrolBoat),
				"Horizontal",
			);
		});

		describe("if cell is already marked", () => {
			it("Should return not accept strike", () => {
				// arrange
				playah.receiveStrike([4, 7]);
				// act
				const deniedStrike = playah.receiveStrike([4, 7]);
				// assert
				expect(deniedStrike).toBe(StrikeStatusCode.CELL_ALREADY_MARKED);
			});
		});

		describe("if Ship was hit", () => {
			it("Should return TARGET_HIT", () => {
				// act
				const sucessfullStrike = playah.receiveStrike([4, 7]);
				// assert
				expect(sucessfullStrike).toBe(StrikeStatusCode.TARGET_HIT);
			});
			it("Should mark its oceanGrid with a HIT_FLAG", () => {
				// act
				playah.receiveStrike([4, 7]);
				// assert
				expect(playah.board.isMarkedOnOcean([4, 7], HIT_FLAG)).toBeTruthy();
			});
			it("Should deal damage to hit Ship if above 1 hp", () => {
				// arrange
				const ship = playah.getShip(UnitType.PatrolBoat);
				const hp = ship.currentHP;
				// act
				playah.receiveStrike([4, 7]);
				// assert
				expect(ship.currentHP).toBe(hp - 1);
			});
			describe("If ship is destroyed", () => {
				it("Should return TARGET_DESTROYED and ship type", () => {
					// arrange
					const ship = playah.getShip(UnitType.PatrolBoat);
					ship.currentHP = 1;
					// act
					const result = playah.receiveStrike([4, 7]);
					// assert
					expect(result).toBe(StrikeStatusCode.TARGET_DESTROYED);
				});
				it("Should return FLEET_VANQUISHED! if destroyed ship was last on fleet", () => {
					// arrange mock player with only on ship
					playah.getShip(UnitType.Battleship).currentHP = 0;
					playah.getShip(UnitType.Carrier).currentHP = 0;
					playah.getShip(UnitType.Destroyer).currentHP = 0;
					playah.getShip(UnitType.Submarine).currentHP = 0;
					playah.getShip(UnitType.PatrolBoat).currentHP = 1;
					// act
					const result = playah.receiveStrike([4, 7]);
					// assert
					expect(result).toBe(StrikeStatusCode.FLEET_VANQUISHED);
				});
			});
		});

		describe("if Strike missed ship", () => {
			it("Should return false", () => {
				// act
				const sucessfullStrike = playah.receiveStrike([2, 1]);
				// assert
				expect(sucessfullStrike).toBe(StrikeStatusCode.TARGET_MISS);
			});
			it("should mark its oceanGrid with a MISS_FLAG", () => {
				// act
				playah.receiveStrike([2, 1]);
				// assert
				expect(playah.board.isMarkedOnOcean([2, 1], MISS_FLAG)).toBeTruthy();
			});
		});
	});
});

describe("GameManager", () => {
	let game: GameEngine;
	let patrol: Ship;
	let destroyer: Ship;
	beforeEach(() => {
		game = new GameEngine("Bob", "Jannet");
		patrol = new Ship(UnitType.PatrolBoat, 2);
		destroyer = new Ship(UnitType.Destroyer, 3);
	describe("changeTurn", () => {
		it("Should swap attackingPlayer and defendingPlayer", () => {
			// act
			game.changeTurn();
			// assert
			expect(game.attackingPlayer.name).toBe("Jannet");
			expect(game.defendingPlayer.name).toBe("Bob");
		});
	});

	describe("playOutTurn", () => {
		describe("If attack is sucessfull", () => {
			it("Should reutrn TARGET_HIT", () => {
				// arrange
				game.defendingPlayer.board.placeShip([2, 2], patrol, "Vertical");
				// act
				let result = game.playOutTurn([2, 2]);
				// assert
				expect(result).toBe(StrikeStatusCode.TARGET_HIT);
			});
			it("Should pass the correct argument to recordStrike()", () => {
				// arrange
				game.defendingPlayer.board.placeShip([2, 2], patrol, "Vertical");

				// create spy on the method to monitor
				const recordStrikeSpy = spyOn(game.attackingPlayer, "recordStrike");

				// act
				game.playOutTurn([2, 2]);
				// assert that attackingPlayer.recordStrike was called with correct boolean
				expect(recordStrikeSpy).toHaveBeenCalledWith([2, 2], true); // TODO
			});
			describe("If ship is destroyed", () => {
				it("Should return TARGET_DESTROYED", () => {
					// arrange
					game.defendingPlayer.board.placeShip([2, 2], patrol, "Vertical");
					game.defendingPlayer.getShip(UnitType.PatrolBoat).currentHP = 1;
					// act
					let result = game.playOutTurn([2, 2]);
					// assert
					expect(result).toBe(StrikeStatusCode.TARGET_DESTROYED);
				});
				it("Should correctly set lastSunkShip variable on the class", () => {
					// arrange
					game.defendingPlayer.board.placeShip([2, 2], patrol, "Vertical");
					game.defendingPlayer.getShip(UnitType.PatrolBoat).currentHP = 1;
					// act
					let result = game.playOutTurn([2, 2]);
					// assert the direct side effect on THIS object
					expect(game.lastSunkShip).toBe(UnitType.PatrolBoat);
				});
				it("Should end the game if destroyed ship is the last on the fleet", () => {
					// arrange
					game.defendingPlayer.getShip(UnitType.Battleship).currentHP = 0;
					game.defendingPlayer.getShip(UnitType.Carrier).currentHP = 0;
					game.defendingPlayer.getShip(UnitType.Destroyer).currentHP = 0;
					game.defendingPlayer.getShip(UnitType.Submarine).currentHP = 0;
					game.defendingPlayer.getShip(UnitType.PatrolBoat).currentHP = 1;

					game.defendingPlayer.board.placeShip([2, 2], patrol, "Vertical");

					// act
					let result = game.playOutTurn([2, 2]);
					// assert
					expect(result).toBe(StrikeStatusCode.FLEET_VANQUISHED);
				});
			});
		});
		describe("If attack fails", () => {
			it("Should return TARGET_MISS when hitting water", () => {
				// act
				let result = game.playOutTurn([6, 6]);
				// assert
				expect(result).toBe(StrikeStatusCode.TARGET_MISS);
			});
			it("Should return CELL_ALREADY_MARKED when attacking same spot", () => {
				// act
				game.playOutTurn([6, 6]); // p1 attacks then switches turn
				game.playOutTurn([6, 6]); // p2 attacks then switches turn
				let result = game.playOutTurn([6, 6]); // p1 attacks same spot again
				// assert
				expect(result).toBe(StrikeStatusCode.CELL_ALREADY_MARKED);
			});
			it("Should pass the correct argument to recordStrike()", () => {
				// create spy on the method to monitor
				const recordStrikeSpy = spyOn(game.attackingPlayer, "recordStrike");

				// act
				game.playOutTurn([6, 6]);
				// assert that attackingPlayer.recordStrike was called with correct boolean
				expect(recordStrikeSpy).toHaveBeenCalledWith([6, 6], false); // TODO
			});
		});
	});
});
