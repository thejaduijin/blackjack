import * as PIXI from 'pixi.js'

import { Dealer } from '../components/Dealer'
import { ChipTray } from '../components/ChipTray'
import { HUD } from '../components/HUD'
import { GameManager } from '../managers/GameManager'
import { BetManager } from '../managers/BetManager'
import { Table } from '../components/Table'
import { Theme, goldTextFill } from '../ui/Theme'
import gsap from 'gsap'
import { ResultPopup } from '../components/ResultPopup'
import { Chip } from '../components/Chip'
import { IconButton } from '../components/IconButton'
import { InsurancePopup } from '../components/InsurancePopup'
import { HandDisplay } from '../components/HandDisplay'
import { calculateHand } from '../utils/BlackjackUtils'

export class GameScene extends PIXI.Container {
    gameManager = new GameManager()
    betManager = new BetManager()
    showDealerCards = false
    isFirstAction = false
    newGameBtn!: IconButton
    clearBtn!: IconButton
    undoBtn!: IconButton
    doubleBtn!: IconButton
    dealBtn!: IconButton
    hitBtn!: IconButton
    standBtn!: IconButton
    chipTray!: ChipTray
    splitBtn!: IconButton

    betSpot!: PIXI.Graphics
    betLabel!: PIXI.Text
    table!: Table
    portrait = false
    spotGroup = new PIXI.Container()
    screenW = 0
    screenH = 0
    private prevChipCount = 0

    dealer = new Dealer()
    hud = new HUD()
    popup = new ResultPopup()

    playerContainer = new PIXI.Container()
    dealerContainer = new PIXI.Container()
    betContainer = new PIXI.Container()
    gameControlContainer = new PIXI.Container()
    gamePlayContainer = new PIXI.Container()


    insurancePopup = new InsurancePopup()

    handDisplay0 = new HandDisplay()   // main hand (or left split hand)
    handDisplay1 = new HandDisplay()   // right split hand (hidden when not split)
    dealerHandDisplay = new HandDisplay()

    refreshHUD() {
        this.hud.update(
            this.betManager.balance,
            this.betManager.currentBet
        )
    }

    enableHand() {
        this.dealerHandDisplay.visible = true;
        this.handDisplay0.visible = true;
        this.handDisplay1.visible = true;
    }

    startGame() {
        this.gameControlContainer.visible = false;
        this.gamePlayContainer.visible = true;
        this.chipTray.visible = false;

        this.layoutSpot(true)
        this.disableBettingControls();
        this.enableActionButtons();
        this.enableHand();

        this.playerContainer.removeChildren()
        this.dealerContainer.removeChildren()
        this.showDealerCards = false
        this.gameManager.startRound()
        this.dealer.playDealAnimation()

        this.renderHands()

        const playerBJ = this.gameManager.playerBlackjack()
        const dealerBJ = this.gameManager.dealerBlackjack()

        // Both have blackjack → Push
        if (playerBJ && dealerBJ) {
            this.showDealerCards = true
            this.renderHands()
            this.betManager.balance += this.betManager.currentBet  // return bet only
            this.popup.show('PUSH!')
            this.betManager.currentBet = 0
            this.refreshHUD()
            this.newGameBtn.visible = true
            this.disableGameplayButtons()
            return
        }

        // Player has blackjack, dealer doesn't → Player wins 3:2
        if (playerBJ) {
            this.betManager.balance += this.betManager.currentBet * 2.5
            this.popup.show('BLACKJACK!')
            this.betManager.currentBet = 0
            this.refreshHUD()
            this.newGameBtn.visible = true
            this.disableGameplayButtons()
            return
        }

        // Dealer has blackjack, player doesn't → Dealer wins, reveal cards
        if (dealerBJ) {
            this.showDealerCards = true
            this.renderHands()
            this.popup.show('DEALER BLACKJACK!')
            this.betManager.currentBet = 0
            this.refreshHUD()
            this.newGameBtn.visible = true
            this.disableGameplayButtons()
            return
        }

        // Normal round continues — player acts
        this.isFirstAction = true
        this.updateActionButtons()

        // Dealer upcard is index 0
        const dealerUpcard = this.gameManager.dealerCards[0]
        const isAce = dealerUpcard.split('_')[1] === '1'

        if (isAce) {
            this.offerInsurance()
            return
        }
    }

    offerInsurance() {
        const insuranceAmount = Math.floor(this.betManager.currentBet / 2)

        // Skip insurance popup if bet is too small (e.g. $1)
        if (insuranceAmount === 0) {
            this.enableActionButtons()
            this.updateActionButtons()
            return
        }

        // Disable player actions while popup is open
        this.disableActionButtons()

        this.insurancePopup.show(
            insuranceAmount,

            // onYes
            () => {
                const success = this.betManager.placeInsurance()
                if (!success) {
                    this.popup.show('NOT ENOUGH BALANCE!', 0)
                }
                this.refreshHUD()
                this.enableActionButtons()
                this.updateActionButtons()
            },

            // onNo
            () => {
                this.enableActionButtons()
                this.updateActionButtons()
            }
        )
    }

    // hitPlayer() {
    //     this.isFirstAction = false
    //     this.updateActionButtons()
    //     this.gameManager.hitPlayer()
    //     this.renderHands()

    //     if (this.gameManager.playerBusted()) {
    //         console.log('PLAYER BUSTED')
    //         this.popup.show('BUSTED!')
    //         this.betManager.currentBet = 0
    //         this.refreshHUD()
    //         this.newGameBtn.visible = true
    //         this.disableGameplayButtons()
    //     }
    // }

    hitPlayer() {
        this.isFirstAction = false
        this.updateActionButtons()
        this.gameManager.hitPlayer()
        this.renderHands()

        if (this.gameManager.playerBusted()) {
            if (this.gameManager.isSplit && !this.gameManager.isLastHand()) {
                // Hand 0 busted — move to hand 1
                this.popup.show('BUSTED! NEXT HAND', 0.5)
                this.gameManager.nextHand()
                this.isFirstAction = true
                setTimeout(() => {
                    this.popup.hide()
                    this.renderHands()
                    this.updateActionButtons()
                }, 2200)
            } else {
                // Last hand or no split — end round
                this.popup.show('BUSTED!')
                this.betManager.currentBet = 0
                this.refreshHUD()
                this.newGameBtn.visible = true
                this.disableGameplayButtons()
            }
        }
    }

    // dealerTurn() {
    //     this.showDealerCards = true
    //     this.renderHands()

    //     // DEALER BLACKJACK CHECK HERE
    //     if (this.gameManager.dealerBlackjack()) {
    //         this.popup.show('DEALER BLACKJACK!');
    //         this.betManager.currentBet = 0;
    //         this.refreshHUD();
    //         this.newGameBtn.visible = true;
    //         this.disableGameplayButtons();
    //         return;
    //     }

    //     while (this.gameManager.getDealerTotal() < 17) {
    //         this.gameManager.hitDealer()
    //     }

    //     this.renderHands()
    //     this.checkWinner()
    // }

    dealerTurn() {
        // If split and on hand 0 — move to hand 1 first
        if (this.gameManager.isSplit && !this.gameManager.isLastHand()) {
            this.gameManager.nextHand()
            this.isFirstAction = true
            this.renderHands()
            this.updateActionButtons()
            return
        }

        // All hands done — dealer plays
        this.showDealerCards = true
        this.renderHands()

        while (this.gameManager.getDealerTotal() < 17) {
            this.gameManager.hitDealer()
        }

        this.renderHands()
        this.checkWinner()
    }

    // dealerTurn() {
    //     this.showDealerCards = true
    //     this.renderHands()

    //     // S17 rule: dealer stands on 17 or higher (including soft 17)
    //     while (this.gameManager.getDealerTotal() < 17) {
    //         this.gameManager.hitDealer()
    //     }

    //     this.renderHands()
    //     this.checkWinner()
    // }

    // checkWinner() {
    //     const player = this.gameManager.getPlayerTotal()
    //     const dealer = this.gameManager.getDealerTotal()
    //     const bet = this.betManager.currentBet

    //     // Resolve insurance if it was placed
    //     if (this.betManager.insuranceBet > 0) {
    //         if (this.gameManager.dealerBlackjack()) {
    //             this.betManager.resolveInsuranceWin()
    //         } else {
    //             this.betManager.resolveInsuranceLoss()
    //         }
    //     }

    //     if (dealer > 21) {
    //         this.betManager.balance += bet * 2
    //         this.popup.show('PLAYER WINS!')
    //     } else if (player > dealer) {
    //         this.betManager.balance += bet * 2
    //         this.popup.show('PLAYER WINS!')
    //     } else if (dealer > player) {
    //         this.popup.show('DEALER WINS!')
    //     } else {
    //         this.betManager.balance += bet
    //         this.popup.show('PUSH!')
    //     }

    //     this.betManager.currentBet = 0
    //     this.refreshHUD()
    //     this.newGameBtn.visible = true
    //     this.disableGameplayButtons()
    // }


    checkWinner() {
        const dealer = this.gameManager.getDealerTotal()

        // Resolve insurance
        if (this.betManager.insuranceBet > 0) {
            if (this.gameManager.dealerBlackjack()) {
                this.betManager.resolveInsuranceWin()
            } else {
                this.betManager.resolveInsuranceLoss()
            }
        }

        if (this.gameManager.isSplit) {
            let resultMsg = ''
            let totalWin = 0

            for (let i = 0; i < 2; i++) {
                const handTotal = this.gameManager.getHandTotal(i)
                const bet = i === 0 ? this.betManager.currentBet : this.betManager.splitBet
                const busted = handTotal > 21

                if (busted) {
                    resultMsg += `H${i + 1}: LOSE  `
                } else if (dealer > 21 || handTotal > dealer) {
                    totalWin += bet * 2
                    resultMsg += `H${i + 1}: WIN  `
                } else if (handTotal === dealer) {
                    totalWin += bet
                    resultMsg += `H${i + 1}: PUSH  `
                } else {
                    resultMsg += `H${i + 1}: LOSE  `
                }
            }

            this.betManager.balance += totalWin
            this.betManager.currentBet = 0
            this.betManager.resetSplitBet()
            this.popup.show(resultMsg.trim())

        } else {
            // Normal single hand resolution
            const player = this.gameManager.getPlayerTotal()
            const bet = this.betManager.currentBet

            if (dealer > 21 || player > dealer) {
                this.betManager.balance += bet * 2
                this.popup.show('PLAYER WINS!')
            } else if (dealer > player) {
                this.popup.show('DEALER WINS!')
            } else {
                this.betManager.balance += bet
                this.popup.show('PUSH!')
            }

            this.betManager.currentBet = 0
        }

        this.refreshHUD()
        this.newGameBtn.visible = true
        this.disableGameplayButtons()
    }

    // checkWinner() {
    //     const player = this.gameManager.getPlayerTotal()
    //     const dealer = this.gameManager.getDealerTotal()

    //     const bet = this.betManager.currentBet

    //     if (dealer > 21) {
    //         this.betManager.balance += bet * 2
    //         this.popup.show('PLAYER WINS!')
    //     } else if (player > dealer) {
    //         this.betManager.balance += bet * 2
    //         this.popup.show('PLAYER WINS!')
    //     } else if (dealer > player) {
    //         this.popup.show('DEALER WINS!')
    //     } else {
    //         this.betManager.balance += bet
    //         this.popup.show('PUSH!')
    //     }

    //     this.betManager.currentBet = 0

    //     this.refreshHUD()
    //     this.newGameBtn.visible = true
    //     this.disableGameplayButtons()
    // }

    renderHands() {
        this.playerContainer.removeChildren()
        this.dealerContainer.removeChildren()

        const visibleDealerCards = this.gameManager.dealerCards.map((value, index) => {
            if (index === 1 && !this.showDealerCards) return 'BACK'
            return value
        })

        const dealerTotal = this.showDealerCards
            ? this.gameManager.getDealerTotal()
            : calculateHand([this.gameManager.dealerCards[0]])  // upcard only

        this.dealerHandDisplay.render(
            visibleDealerCards,
            dealerTotal,
            0,      // no bet label for dealer
            false   // never "active" highlight for dealer
        )
        // Player cards — ALWAYS use HandDisplay0 for normal play too
        if (this.portrait) {
            this.handDisplay0.x = this.screenW / 2 - (this.gameManager.isSplit ? 110 : 40)
        }

        if (this.gameManager.isSplit) {
            this.handDisplay0.visible = true
            this.handDisplay1.visible = true

            this.handDisplay0.render(
                this.gameManager.splitHands[0],
                this.gameManager.getHandTotal(0),
                this.betManager.currentBet,
                this.gameManager.activeHandIndex === 0
            )

            this.handDisplay1.render(
                this.gameManager.splitHands[1],
                this.gameManager.getHandTotal(1),
                this.betManager.splitBet,
                this.gameManager.activeHandIndex === 1
            )

        } else {
            // Normal play — use handDisplay0, hide handDisplay1
            this.handDisplay0.visible = true
            this.handDisplay1.visible = false

            this.handDisplay0.render(
                this.gameManager.playerCards,
                this.gameManager.getPlayerTotal(),
                this.betManager.currentBet,
                true  // always active in normal play
            )
        }
    }

    // renderHands() {
    //     this.playerContainer.removeChildren()
    //     this.dealerContainer.removeChildren()

    //     this.gameManager.playerCards.forEach((value, index) => {
    //         const card = new Card(value)
    //         card.x = index * 90
    //         this.playerContainer.addChild(card)
    //     })

    //     this.gameManager.dealerCards.forEach((value, index) => {
    //         let cardValue = value
    //         if (index === 1 && !this.showDealerCards) {
    //             cardValue = 'BACK'
    //         }
    //         const card = new Card(cardValue)
    //         card.x = index * 90
    //         this.dealerContainer.addChild(card)
    //     })
    // }

    // resetGame() {
    //     this.playerContainer.removeChildren()
    //     this.dealerContainer.removeChildren()

    //     this.gameManager.playerCards = []
    //     this.gameManager.dealerCards = []

    //     this.showDealerCards = false
    //     this.isFirstAction = false
    //     this.newGameBtn.visible = false
    //     this.popup.visible = false

    //     this.betManager.insuranceBet = 0
    //     this.insurancePopup.visible = false

    //     this.enableGameplayButtons();
    //     this.enableBettingControls();
    //     this.disableActionButtons()

    //     this.refreshHUD()

    //     this.betContainer.removeChildren();
    //     this.updateBetControls()
    // }

    disableHand() {
        this.dealerHandDisplay.visible = false;
        this.handDisplay0.visible = false;
        this.handDisplay1.visible = false;
    }

    resetGame() {
        this.playerContainer.removeChildren()
        this.dealerContainer.removeChildren()
        this.handDisplay0.clear()
        this.handDisplay1.clear()
        this.dealerHandDisplay.clear()
        this.handDisplay1.visible = false
        this.playerContainer.visible = true

        this.gameManager.playerCards = []
        this.gameManager.dealerCards = []
        this.gameManager.isSplit = false
        this.gameManager.splitHands = [[], []]
        this.gameManager.activeHandIndex = 0

        this.showDealerCards = false
        this.isFirstAction = false
        this.newGameBtn.visible = false
        this.popup.visible = false

        this.betManager.insuranceBet = 0
        this.betManager.resetSplitBet()
        this.insurancePopup.visible = false

        this.enableGameplayButtons()
        this.enableBettingControls()
        this.disableActionButtons()

        this.refreshHUD()
        this.betContainer.removeChildren()
        this.prevChipCount = 0
        this.updateBetControls()

        this.disableHand();
        this.layoutSpot(false)

        this.gamePlayContainer.visible = false;
        this.chipTray.visible = true;
    }

    // addDealer(app: PIXI.Application) {
    //     this.dealer.x = app.screen.width / 2
    //     this.dealer.y = 120
    //     this.addChild(this.dealer);

    //     this.dealerContainer.x = app.screen.width / 4;
    //     this.dealerContainer.y = app.screen.height / 3;
    //     this.addChild(this.dealerContainer)
    // }

    addDealer(app: PIXI.Application) {
        this.dealer.x = app.screen.width / 2
        this.dealer.y = 120
        if (this.portrait) {
            this.dealer.position.set(app.screen.width - 80, 72)
            this.dealer.scale.set(0.5)
        }
        this.addChild(this.dealer)

        // Keep dealerContainer for card sprites
        this.dealerContainer.x = app.screen.width / 4
        this.dealerContainer.y = app.screen.height / 3
        this.addChild(this.dealerContainer)

        // Dealer HandDisplay — same position as dealerContainer
        this.dealerHandDisplay.x = app.screen.width / 4
        this.dealerHandDisplay.y = app.screen.height / 3
        this.dealerHandDisplay.visible = false;
        if (this.portrait) {
            this.dealerHandDisplay.scale.set(0.7)
            this.dealerHandDisplay.position.set(app.screen.width / 2 - 40, 140)
        }
        this.addChild(this.dealerHandDisplay)
    }

    createHUD() {
        this.hud.x = 52
        this.hud.y = 48
        if (this.portrait) {
            this.hud.position.set(34, 34)
            this.hud.scale.set(0.62)
        }
        this.addChild(this.hud)
    }

    // addPlayer(app: PIXI.Application) {
    //     this.playerContainer.x = (app.screen.width / 2) + 200;
    //     this.playerContainer.y = app.screen.height / 3;
    //     this.addChild(this.playerContainer)
    // }

    addPlayer(app: PIXI.Application) {
        // Hand 0 — main player hand position (right side)
        this.handDisplay0.x = app.screen.width / 2 + 250;
        this.handDisplay0.y = app.screen.height / 3
        this.handDisplay0.visible = false;
        this.addChild(this.handDisplay0)

        // Hand 1 — split second hand (further right), hidden until split
        this.handDisplay1.x = app.screen.width / 2 + 350
        this.handDisplay1.y = app.screen.height / 3
        this.handDisplay1.visible = false
        this.addChild(this.handDisplay1)

        if (this.portrait) {
            this.handDisplay0.scale.set(0.7)
            this.handDisplay1.scale.set(0.7)
            this.handDisplay0.y = this.handDisplay1.y = 300
            this.handDisplay0.x = app.screen.width / 2 - 40
            this.handDisplay1.x = app.screen.width / 2 + 10
        }
    }

    splitButton(app: any, yPos: number) {
        this.splitBtn = new IconButton('btn_split', 'SPLIT', 48, 48, () => {
            this.handleSplit()
        })
        this.splitBtn.position.set(app.screen.width - 280, yPos)
        this.gamePlayContainer.addChild(this.splitBtn);

        // this.addChild(this.splitBtn)
    }

    handleSplit() {
        if (!this.isFirstAction) return
        if (!this.gameManager.canSplit()) return

        const success = this.betManager.placeSplitBet()
        if (!success) {
            this.popup.show('NOT ENOUGH BALANCE!', 0)
            return
        }

        this.gameManager.executeSplit()
        this.isFirstAction = true  // first action resets for new hand
        this.renderHands()
        this.refreshHUD()

        // Split Aces — one card each, auto-stand both
        if (this.gameManager.isSplitAces()) {
            this.popup.show('SPLIT ACES — ONE CARD EACH')
            this.disableActionButtons()
            setTimeout(() => this.dealerTurn(), 1500)
            return
        }

        this.updateActionButtons()
        this.splitBtn.setDisabled(true)  // no resplit
    }

    createChipTray(app: PIXI.Application) {
        this.chipTray = new ChipTray((amount) => {
            this.betManager.placeBet(amount)
            this.renderPlacedBet()
            this.refreshHUD();
            this.updateBetControls();
        })

        window.innerWidth > window.innerHeight  ? this.chipTray.x = app.screen.width / 2 - 200 : this.chipTray.x = app.screen.width / 2 - 150;
        this.chipTray.y = app.screen.height - 100

        window.innerWidth > window.innerHeight ? this.chipTray.scale.set(1) : this.chipTray.scale.set(0.7)
        if (this.portrait) {
            // tray content spans x -60 .. 510 (centre 225)
            const k = Math.min(1, (app.screen.width - 60) / 570)
            this.chipTray.scale.set(k)
            this.chipTray.x = app.screen.width / 2 - 225 * k
            this.chipTray.y = app.screen.height - 80
        }
        this.addChild(this.chipTray);
    }

    createPopUp(app: PIXI.Application) {
        this.popup.x = app.screen.width / 2
        this.popup.y = app.screen.height / 2
        this.addChild(this.popup);
    }

    clearButton(yPos: number) {
        this.clearBtn = new IconButton('btn_clear', 'CLEAR', 44, 44, () => {
            this.betManager.clearBet()
            this.betContainer.removeChildren()
            this.prevChipCount = 0
            this.refreshHUD();
            this.updateBetControls();
        }, Theme.lose)
        window.innerWidth > window.innerHeight ? this.clearBtn.position.set(90, yPos) : this.clearBtn.position.set(100, yPos - 80);
        this.gameControlContainer.addChild(this.clearBtn);
        this.addChild(this.gameControlContainer);
    }

    undoButton(yPos: number) {
        this.undoBtn = new IconButton('btn_undo', 'UNDO', 48, 48, () => {
            this.betManager.undoBet()
            this.renderBetChips(this.betManager.currentBet)
            this.refreshHUD();
            this.updateBetControls();
        })
        window.innerWidth > window.innerHeight ? this.undoBtn.position.set(170, yPos) : this.undoBtn.position.set(100, yPos - 170)
        this.gameControlContainer.addChild(this.undoBtn);
        // this.addChild(this.undoBtn)
    }

    doubleButton(yPos: number) {
        this.doubleBtn = new IconButton('btn_double', 'DOUBLE', 48, 48, () => {
            this.handleDoubleDown()
            // this.betManager.doubleBet();
            // this.refreshHUD();
            // this.updateBetControls();
        })
        window.innerWidth > window.innerHeight ? this.doubleBtn.position.set(250, yPos) : this.doubleBtn.position.set(100, yPos - 260)
        this.gameControlContainer.addChild(this.doubleBtn);

        // this.addChild(this.doubleBtn)
    }

    dealButton(yPos: number) {
        this.dealBtn = new IconButton('btn_deal2', 'DEAL', 48, 48, () => {
            this.startGame()
        }, Theme.win)
        window.innerWidth > window.innerHeight ? this.dealBtn.position.set(330, yPos) : this.dealBtn.position.set(window.innerWidth - 100, yPos - 80)
        this.gameControlContainer.addChild(this.dealBtn);

        // this.addChild(this.dealBtn)
    }

    hitButton(app: any, yPos: number) {
        this.hitBtn = new IconButton('btn_hand', 'HIT', 48, 48, () => {
            this.hitPlayer()
        }, 0x4da3ff)
        this.hitBtn.position.set(app.screen.width - 190, yPos)
        this.gamePlayContainer.addChild(this.hitBtn);

        // this.addChild(this.hitBtn)
    }

    standButton(app: any, yPos: number) {
        this.standBtn = new IconButton('btn_stand', 'STAND', 48, 48, () => {
            this.dealerTurn()
        }, Theme.lose)
        this.standBtn.position.set(app.screen.width - 100, yPos)
        this.gamePlayContainer.addChild(this.standBtn)
        this.addChild(this.gamePlayContainer);
    }

    newGameButton(app: any, yPos: number) {
        this.newGameBtn = new IconButton('btn_new_game', 'NEW GAME', 48, 48, () => {
            this.resetGame()
        }, Theme.win)
        this.newGameBtn.position.set(
            app.screen.width - 390,
            yPos
        )
        this.newGameBtn.visible = false;
        this.gamePlayContainer.addChild(this.newGameBtn);

        // this.addChild(this.newGameBtn);
    }

    createBtn(app: PIXI.Application) {
        const buttonY = app.screen.height - 115
        this.clearButton(buttonY);
        this.undoButton(buttonY);
        this.doubleButton(buttonY);
        this.dealButton(buttonY);
        this.hitButton(app, buttonY);
        this.standButton(app, buttonY);
        this.newGameButton(app, buttonY);
        this.splitButton(app, buttonY)
    }


    constructor(app: PIXI.Application) {
        super();
        this.screenW = app.screen.width
        this.screenH = app.screen.height
        this.portrait = this.screenW < this.screenH
        this.table = new Table(app.screen.width, app.screen.height)
        this.addChild(this.table)
        this.dealerHandDisplay.dealOrigin = this.table.shoePos
        this.dealerHandDisplay.delayOffset = 0.15
        this.handDisplay0.dealOrigin = this.table.shoePos
        this.handDisplay1.dealOrigin = this.table.shoePos
        this.addDealer(app);
        this.addPlayer(app);
        this.createChipTray(app);
        this.createHUD();
        this.betSpotCell(app);
        this.addBetText();
        this.createBtn(app)
        if (this.portrait) this.layoutPortraitButtons()
        this.disableActionButtons();
        this.updateBetControls();
        this.createPopUp(app)
        this.popup.maxWidth = app.screen.width - 30
        this.insurancePopup.maxWidth = app.screen.width - 30
        this.createInsurancePopup(app)
        this.setPositions();
    }

    createInsurancePopup(app: PIXI.Application) {
        this.insurancePopup.x = app.screen.width / 2
        this.insurancePopup.y = app.screen.height / 2
        this.addChild(this.insurancePopup)
    }


    disableGameplayButtons() {
        this.clearBtn.eventMode = 'none'
        this.undoBtn.eventMode = 'none'
        this.doubleBtn.eventMode = 'none'
        this.dealBtn.eventMode = 'none'
        this.hitBtn.eventMode = 'none'
        this.standBtn.eventMode = 'none'
        this.chipTray.eventMode = 'none'

        this.clearBtn.alpha = 0.5
        this.undoBtn.alpha = 0.5
        this.doubleBtn.alpha = 0.5
        this.dealBtn.alpha = 0.5
        this.hitBtn.alpha = 0.5
        this.standBtn.alpha = 0.5
        this.chipTray.alpha = 0.5
    }

    enableGameplayButtons() {
        this.clearBtn.eventMode = 'static'
        this.undoBtn.eventMode = 'static'
        this.doubleBtn.eventMode = 'static'
        this.dealBtn.eventMode = 'static'
        this.hitBtn.eventMode = 'static'
        this.standBtn.eventMode = 'static'
        this.chipTray.eventMode = 'static'

        this.clearBtn.alpha = 1
        this.undoBtn.alpha = 1
        this.doubleBtn.alpha = 1
        this.dealBtn.alpha = 1
        this.hitBtn.alpha = 1
        this.standBtn.alpha = 1
        this.chipTray.alpha = 1
    }

    disableBettingControls() {
        this.dealBtn.eventMode = 'none'
        this.clearBtn.eventMode = 'none'
        this.undoBtn.eventMode = 'none'
        this.doubleBtn.eventMode = 'none'
        this.chipTray.eventMode = 'none'

        this.dealBtn.alpha = 0.5
        this.clearBtn.alpha = 0.5
        this.undoBtn.alpha = 0.5
        this.doubleBtn.alpha = 0.5
        this.chipTray.alpha = 0.5


    }

    enableBettingControls() {
        this.dealBtn.eventMode = 'static'
        this.clearBtn.eventMode = 'static'
        this.undoBtn.eventMode = 'static'
        this.doubleBtn.eventMode = 'static'
        this.chipTray.eventMode = 'static'

        this.dealBtn.alpha = 1
        this.clearBtn.alpha = 1
        this.undoBtn.alpha = 1
        this.doubleBtn.alpha = 1
        this.chipTray.alpha = 1
    }

    disableActionButtons() {
        if (!this.hitBtn || !this.standBtn || !this.splitBtn) return
        this.hitBtn.eventMode = 'none'
        this.standBtn.eventMode = 'none'
        this.splitBtn.eventMode = 'none'
        this.hitBtn.alpha = 0.5
        this.standBtn.alpha = 0.5
        this.splitBtn.alpha = 0.5
    }

    enableActionButtons() {
        if (!this.hitBtn || !this.standBtn || !this.splitBtn) return
        this.hitBtn.eventMode = 'static'
        this.standBtn.eventMode = 'static'
        this.splitBtn.eventMode = 'static'
        this.hitBtn.alpha = 1
        this.standBtn.alpha = 1
        this.splitBtn.alpha = 1
    }

    renderPlacedBet() {
        this.renderBetChips(this.betManager.currentBet)
        this.gameControlContainer.visible = true;
        this.gamePlayContainer.visible = false;
    }

    addBetText() {
        this.betLabel = new PIXI.Text({
            text: 'PLACE YOUR BET',
            style: {
                fontFamily: Theme.fontTitle,
                fontSize: 18,
                fontWeight: '700',
                letterSpacing: 3,
                fill: goldTextFill(),
                stroke: { color: 0x000000, width: 3 },
            },
        })
        this.betLabel.anchor.set(0.5)
        this.betLabel.x = 0
        this.betLabel.y = 78
        this.spotGroup.addChild(this.betLabel)
    }

    betSpotCell(app: any) {
        this.betSpot = new PIXI.Graphics();
        this.betSpot.circle(0, 0, 62).fill({ color: Theme.gold, alpha: 0.12 })
        this.betSpot.circle(0, 0, 50).fill({ color: 0x06240f, alpha: 0.55 })
        this.betSpot.circle(0, 0, 50).stroke({ width: 4, color: Theme.gold, alpha: 0.9 })
        this.betSpot.circle(0, 0, 42).stroke({ width: 1.5, color: Theme.gold, alpha: 0.4 })

        this.spotGroup.position.set(
            app.screen.width / 2,
            this.portrait ? app.screen.height * 0.44 : app.screen.height - 275
        )
        this.spotGroup.addChild(this.betSpot)
        this.addChild(this.spotGroup);
        gsap.to(this.betSpot.scale, { x: 1.06, y: 1.06, duration: 1.2, yoyo: true, repeat: -1, ease: 'sine.inOut' })

        this.betContainer.position.set(0, 0)
        this.spotGroup.addChild(this.betContainer);
    }

    updateBetControls() {
        const hasBet = this.betManager.currentBet > 0;
        this.betLabel.text = hasBet ? `$${this.betManager.currentBet}` : 'PLACE YOUR BET'
        this.dealBtn.setDisabled(!hasBet);
        this.clearBtn.setDisabled(!hasBet);
        this.undoBtn.setDisabled(!hasBet);
        this.doubleBtn.setDisabled(!hasBet)
    }

    handleDoubleDown() {
        // In-game Double Down
        if (this.gameManager.playerCards.length > 0) {
            if (!this.isFirstAction) return

            const success = this.betManager.doubleDown()
            if (!success) {
                this.popup.show('NOT ENOUGH BALANCE!', 0)
                return
            }

            this.isFirstAction = false
            this.refreshHUD()
            this.gameManager.hitPlayer()
            this.renderHands()

            if (this.gameManager.playerBusted()) {
                this.popup.show('BUSTED!')
                this.betManager.currentBet = 0
                this.refreshHUD()
                this.newGameBtn.visible = true
                this.disableGameplayButtons()
                return
            }

            this.dealerTurn()
            return
        }

        // Pre-deal: double the bet
        const currentBet = this.betManager.currentBet
        if (currentBet <= 0) return
        if (this.betManager.balance < currentBet) return

        this.betManager.doubleBet()
        this.renderBetChips(this.betManager.currentBet)  // re-render consolidated chips
        this.refreshHUD()
        this.updateBetControls()
    }

    updateActionButtons() {
        const canDouble = this.isFirstAction && this.betManager.balance >= this.betManager.currentBet
        const canSplit = this.isFirstAction && this.gameManager.canSplit() && !this.gameManager.isSplit

        this.doubleBtn.setDisabled(!canDouble)
        this.splitBtn.setDisabled(!canSplit)
    }

    renderBetChips(total: number) {
        this.betContainer.removeChildren()

        const denominations = [100, 50, 25, 10, 5, 1]
        const chips: number[] = []

        let remaining = total
        for (const denom of denominations) {
            while (remaining >= denom) {
                chips.push(denom)
                remaining -= denom
            }
        }

        // Render stack bottom to top with offset
        chips.forEach((denom, index) => {
            const chip = new Chip(denom)
            chip.scale.set(0.8)
            chip.x = 0
            chip.y = -(index * 6)  // stack upward
            this.betContainer.addChild(chip)

            // newly added chips drop onto the stack
            if (index >= this.prevChipCount) {
                gsap.from(chip, { y: chip.y - 120, alpha: 0, duration: 0.35, ease: 'bounce.out' })
            }
        })
        this.prevChipCount = chips.length
    }

    /** Portrait only: shrink the bet spot into the corner once cards are dealt. */
    layoutSpot(play: boolean) {
        if (!this.portrait) return
        gsap.to(this.table.texts, { alpha: play ? 0 : 1, duration: 0.4 })
        gsap.to(this.spotGroup, {
            x: play ? 62 : this.screenW / 2,
            y: play ? 150 : this.screenH * 0.44,
            duration: 0.4,
            ease: 'power2.inOut',
        })
        gsap.to(this.spotGroup.scale, {
            x: play ? 0.5 : 1,
            y: play ? 0.5 : 1,
            duration: 0.4,
            ease: 'power2.inOut',
        })
    }

    layoutPortraitButtons() {
        const w = this.screenW
        const y = this.screenH - 170
        const cols = [0, 1, 2, 3].map(i => 70 + ((w - 140) / 3) * i)
        const place = (b: IconButton, i: number) => {
            b.position.set(cols[i], y)
            b.setBaseScale(0.8)
        }
        place(this.clearBtn, 0)
        place(this.undoBtn, 1)
        place(this.doubleBtn, 2)
        place(this.dealBtn, 3)
        place(this.newGameBtn, 0)
        place(this.splitBtn, 1)
        place(this.hitBtn, 2)
        place(this.standBtn, 3)
    }

    setPositions() {
        this.gameControlContainer.x = 0;
        this.gamePlayContainer.x = 0;

        this.gameControlContainer.visible = false;
        this.gamePlayContainer.visible = false;

    }
}