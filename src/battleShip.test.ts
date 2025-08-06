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
	let patrolShip: Ship;
	let destroyer: Ship;

	beforeEach(() => {
		board = new Board();
		patrolShip = new Ship(UnitType.PatrolBoat, 2);
		destroyer = new Ship(UnitType.Destroyer, 3);
	});

	describe("placeShip", () => {
		it("Should place ships on empty cells", () => {
			// arrange
			const position = [2, 2] as Coord;
			// act
			board.placeShip(position, patrolShip, "Vertical");
			// assert
			expect(board.hasShipAt(position)).toBeTrue();
		});

		describe("Ship placement bounds", () => {
			it("Should NOT place ship out of bounds", () => {
				// arrange
				const position = [10, 10] as Coord;
				// act
				const placementAttempt = board.placeShip(
					position,
					patrolShip,
					"Vertical",
				);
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
			board.placeShip(patrolPosition, patrolShip, "Horizontal");
			const destroyerPosition = [5, 2] as Coord;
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
		const position = [4, 5] as Coord;

		it("Should return true if ship exists at coordinate", () => {
			// arrange
			board.placeShip(position, patrolShip, "Vertical");
			// act
			const hasShip = board.hasShipAt(position);
			// assert
			expect(hasShip).toBeTrue();
		});
		it("Should return false for empty cells", () => {
			// act
			const hasShip = board.hasShipAt(position);
			// assert
			expect(hasShip).toBeFalse();
		});
		it("Should return true for marked ship cells", () => {
			// arrange
			board.placeShip(position, patrolShip, "Vertical");
			board.markOceanHit(position);
			// act
			const hasShip = board.hasShipAt(position);
			// assert
			expect(hasShip).toBeTrue();
		});
	});

	describe("getShipTypeAt", () => {
		const position = [4, 5] as Coord;

		it("Should return the correct ship type at coordinate", () => {
			// arrange
			board.placeShip(position, patrolShip, "Vertical");
			// act
			const shipType = board.getShipTypeAt(position);
			// assert
			expect(shipType).toBe(patrolShip.type);
		});

		it("Should return 'Water' if no ship at coordinate", () => {
			// act
			const shipType = board.getShipTypeAt(position);
			// assert
			expect(shipType).toBe(UnitType.water);
		});

		it("Should return correct type even when cell is marked", () => {
			// arrange marked as hit cell
			board.placeShip(position, patrolShip, "Vertical");
			board.markOceanMiss(position);
			// arrange marked as miss cell
			const position2 = [1, 1] as Coord;
			board.placeShip(position2, destroyer, "Horizontal");
			board.markOceanHit(position2);
			// act
			const patrolType = board.getShipTypeAt(position);
			const destroyerType = board.getShipTypeAt(position2);
			// assert
			expect(patrolType).toBe(UnitType.PatrolBoat);
			expect(destroyerType).toBe(UnitType.Destroyer);
		});
	});

	describe("Place Marks", () => {
		// ararnge target
		const target = [3, 3] as Coord;

		it("Should place a 'Hit' flag on ocean when sucessfull strike occurs", () => {
			// act
			board.markOceanHit(target);
			// assert
			expect(board.oceanGrid[3][3] & HIT_FLAG).toBeTruthy();
		});

		it("Should place a 'Miss' flag on ocean when unsucessfull strike occurs", () => {
			// act
			board.markOceanMiss(target);
			// assert
			expect(board.oceanGrid[target[0]][target[1]] & MISS_FLAG).toBeTruthy();
		});

		it("Should place a 'Hit' flag on Targeting grid when sucessfull strike occurs", () => {
			// act
			board.markTargetingHit(target);
			// assert
			expect(board.targetingGrid[target[0]][target[1]] & HIT_FLAG).toBeTruthy();
		});

		it("Should place a 'Miss' flag on Targeting grid when unsucessfull strike occurs", () => {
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
	let testPlayer: Player;

	beforeEach(() => {
		testPlayer = new Player("Test Player");
	});

	describe("getShip(type)", () => {
		it("Should return ship of specified type", () => {
			// act
			const ship = testPlayer.getShip(UnitType.Submarine);
			// assert
			expect(ship).toBeInstanceOf(Ship);
			expect(ship.type).toBe(UnitType.Submarine);
		});
	});

	describe("recordStrike", () => {
		const targetCell = [2, 2] as Coord;

		it("Should update targetingGrid with HIT_FLAG if sucessfull strike", () => {
			// act
			testPlayer.recordStrike(targetCell, true);
			// assert
			expect(
				testPlayer.board.isMarkedOnTargeting(targetCell, HIT_FLAG),
			).toBeTruthy();
		});
		it("Should update targetingGrid with MISS_FLAG if missed strike", () => {
			// act
			testPlayer.recordStrike(targetCell, false);
			// assert
			expect(
				testPlayer.board.isMarkedOnTargeting(targetCell, MISS_FLAG),
			).toBeTruthy();
		});
	});

	describe("receiveStrike", () => {
		const strikeCoord = [4, 7] as Coord;

		beforeEach(() => {
			// place a target
			testPlayer.board.placeShip(
				strikeCoord,
				testPlayer.getShip(UnitType.PatrolBoat),
				"Horizontal",
			);
		});

		describe("if cell is already marked", () => {
			it("Should not accept strike (return CELL_ALREADY_MARKED)", () => {
				// arrange - pre strike to mark the cell
				testPlayer.receiveStrike(strikeCoord);
				// act
				const deniedStrike = testPlayer.receiveStrike(strikeCoord);
				// assert
				expect(deniedStrike).toBe(StrikeStatusCode.CELL_ALREADY_MARKED);
			});
		});

		describe("If a Ship was hit", () => {
			it("Should return TARGET_HIT if ship not destroyed", () => {
				// act
				const sucessfullStrike = testPlayer.receiveStrike(strikeCoord);
				// assert
				expect(sucessfullStrike).toBe(StrikeStatusCode.TARGET_HIT);
			});
			it("Should mark its oceanGrid with a HIT_FLAG", () => {
				// act
				testPlayer.receiveStrike(strikeCoord);
				// assert
				expect(
					testPlayer.board.isMarkedOnOcean(strikeCoord, HIT_FLAG),
				).toBeTruthy();
			});
			it("Should deal 1 damage to hit Ship", () => {
				// arrange
				const ship = testPlayer.getShip(UnitType.PatrolBoat);
				const initialHp = ship.currentHP;
				// act
				testPlayer.receiveStrike(strikeCoord);
				// assert
				expect(ship.currentHP).toBe(initialHp - 1);
			});
			it("Should destroy hit ship and return TARGET_DESTROYED if at 1 hp", () => {
				// arrange to be at 1 hp
				testPlayer.getShip(UnitType.PatrolBoat).currentHP = 1;
				// act
				const result = testPlayer.receiveStrike(strikeCoord);
				// assert
				expect(result).toBe(StrikeStatusCode.TARGET_DESTROYED);
			});
			it("Should return FLEET_VANQUISHED! if destroyed ship was last on fleet", () => {
				// arrange fleet witn only ont ship left
				testPlayer.getShip(UnitType.Battleship).currentHP = 0;
				testPlayer.getShip(UnitType.Carrier).currentHP = 0;
				testPlayer.getShip(UnitType.Destroyer).currentHP = 0;
				testPlayer.getShip(UnitType.Submarine).currentHP = 0;
				testPlayer.getShip(UnitType.PatrolBoat).currentHP = 1;
				// act
				const result = testPlayer.receiveStrike(strikeCoord);
				// assert
				expect(result).toBe(StrikeStatusCode.FLEET_VANQUISHED);
			});
		});

		describe("if Strike missed ship", () => {
			// arrange
			const missCoord = [2, 1] as Coord;

			it("Should return TARGET_MISS", () => {
				// act
				const missedStrike = testPlayer.receiveStrike(missCoord);
				// assert
				expect(missedStrike).toBe(StrikeStatusCode.TARGET_MISS);
			});
			it("should mark its oceanGrid with a MISS_FLAG", () => {
				// act
				testPlayer.receiveStrike(missCoord);
				// assert
				expect(
					testPlayer.board.isMarkedOnOcean(missCoord, MISS_FLAG),
				).toBeTruthy();
			});
		});
	});
});

describe("GameManager", () => {
	let game: GameEngine;

	beforeEach(() => {
		game = new GameEngine("Bob", "Jannet");
	});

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
		const targetCoord = [2, 2] as Coord;

		// arrange target ship
		beforeEach(() => {
			game.defendingPlayer.board.placeShip(
				targetCoord,
				new Ship(UnitType.PatrolBoat, 2),
				"Vertical",
			);
		});

		describe("If attack is sucessfull", () => {
			it("Should return TARGET_HIT", () => {
				// act
				let result = game.playOutTurn(targetCoord);
				// assert
				expect(result).toBe(StrikeStatusCode.TARGET_HIT);
			});

			it("Should pass the correct argument to recordStrike()", () => {
				// create spy on the method to monitor
				const recordStrikeSpy = spyOn(game.attackingPlayer, "recordStrike");
				// act
				game.playOutTurn(targetCoord);
				// assert that attackingPlayer.recordStrike was called with correct boolean
				expect(recordStrikeSpy).toHaveBeenCalledWith(targetCoord, true);
			});

			describe("If ship is destroyed", () => {
				// arrange target boat with 1 hp
				beforeEach(() => {
					game.defendingPlayer.getShip(UnitType.PatrolBoat).currentHP = 1;
				});

				it("Should return TARGET_DESTROYED", () => {
					// act
					let result = game.playOutTurn(targetCoord);
					// assert
					expect(result).toBe(StrikeStatusCode.TARGET_DESTROYED);
				});

				it("Should correctly set lastSunkShip variable on this object", () => {
					// act
					let result = game.playOutTurn(targetCoord);
					// assert the direct side effect on THIS object
					expect(game.lastSunkShip).toBe(UnitType.PatrolBoat);
				});

				it("Should end the game if destroyed ship is the last on the fleet", () => {
					// arrange
					game.defendingPlayer.getShip(UnitType.Battleship).currentHP = 0;
					game.defendingPlayer.getShip(UnitType.Carrier).currentHP = 0;
					game.defendingPlayer.getShip(UnitType.Destroyer).currentHP = 0;
					game.defendingPlayer.getShip(UnitType.Submarine).currentHP = 0;
					// act
					let result = game.playOutTurn(targetCoord);
					// assert
					expect(result).toBe(StrikeStatusCode.FLEET_VANQUISHED);
				});
			});
		});

		describe("If attack fails", () => {
			const missCoord = [6, 6] as Coord;

			it("Should return TARGET_MISS when hitting water", () => {
				// act
				let result = game.playOutTurn(missCoord);
				// assert
				expect(result).toBe(StrikeStatusCode.TARGET_MISS);
			});

			it("Should return CELL_ALREADY_MARKED when attacking same spot", () => {
				// act
				game.playOutTurn(missCoord); // p1 attacks then switches turn
				game.playOutTurn(missCoord); // p2 attacks then switches turn
				let result = game.playOutTurn(missCoord); // p1 attacks same spot again
				// assert
				expect(result).toBe(StrikeStatusCode.CELL_ALREADY_MARKED);
			});

			it("Should pass the correct argument to recordStrike()", () => {
				// create spy on the method to monitor
				const recordStrikeSpy = spyOn(game.attackingPlayer, "recordStrike");
				// act
				game.playOutTurn(missCoord);
				// assert that attackingPlayer.recordStrike was called with correct boolean
				expect(recordStrikeSpy).toHaveBeenCalledWith(missCoord, false);
			});
		});
	});
});
