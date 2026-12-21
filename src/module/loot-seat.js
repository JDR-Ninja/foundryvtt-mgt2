const ALIVE = 1500;
const SETTLE = 300;
const RETRY = 5000;

const ID = foundry.utils.randomID();

const pause = ms => new Promise(resolve => { setTimeout(resolve, ms); });

/**
 * Which tab of this browser runs the splits: the server hands a query to every tab of a referee, and they read one
 * ledger. A Web Lock says it where there are any; over plain http, a name in `localStorage` and a call on a channel.
 */
export class LootSeat {

    static #key = "";

    static #locked = false;

    static #channel = null;

    static #alive = () => {};

    static #claim = null;

    static #changed = () => {};

    /** Read from the storage each time: a tab that hung may have been replaced without hearing of it. */
    static get held() {
        return this.#locked || (this.#named && !this.#claim);
    }

    static get #named() {
        return Boolean(this.#channel) && (localStorage.getItem(this.#key) === ID);
    }

    /** @param {() => void} changed   Called when this tab takes the seat, and when it loses it */
    static contend(changed) {
        this.#key = `mgt2.loot.seat.${game.world.id}`;
        this.#changed = changed;
        if ( navigator.locks ) {
            navigator.locks.request(this.#key, () => new Promise(() => {
                this.#locked = true;
                changed();
            }));
            return;
        }
        this.#channel = new BroadcastChannel(this.#key);
        this.#channel.onmessage = ({ data }) => {
            if ( data === "here" ) this.#alive(true);
            else if ( this.#named ) this.#channel.postMessage("here");
        };
        window.addEventListener("storage", ({ key, newValue }) => {
            if ( key !== this.#key ) return;
            if ( newValue ) changed();
            else this.#take();
        });
        window.addEventListener("pagehide", () => { if ( this.#named ) localStorage.removeItem(this.#key); });
        // A background tab runs its timers once a minute, hence the two other occasions: its return and a query.
        document.addEventListener("visibilitychange", () => this.#take());
        setInterval(() => this.#take(), RETRY);
        this.#take();
    }

    /** Whether this tab answers a query: one that does not hold the seat first makes sure that another does. */
    static async answers() {
        if ( this.held ) return true;
        if ( this.#channel ) await this.#take();
        else for ( const end = Date.now() + ALIVE; !this.held && (Date.now() < end); ) await pause(50);
        return this.held;
    }

    static #take() {
        if ( this.held ) return null;
        return this.#claim ??= this.#run().finally(() => {
            this.#claim = null;
            if ( this.held ) this.#changed();
        });
    }

    static async #run() {
        const was = localStorage.getItem(this.#key);
        if ( was ) {
            const alive = new Promise(resolve => { this.#alive = resolve; });
            this.#channel.postMessage("who");
            if ( await Promise.race([alive, pause(ALIVE)]) || (localStorage.getItem(this.#key) !== was) ) return;
        }
        // Two tabs writing together both read the last one's name.
        localStorage.setItem(this.#key, ID);
        await pause(SETTLE);
    }
}
