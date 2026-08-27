// ============================================================
// QUEUE DATA STRUCTURE
// ============================================================
class Queue<T> {
  private items: T[] = [];

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  enqueue(item: T): void {
    this.items.push(item);
  }

  dequeue(): T | undefined {
    if (!this.isEmpty()) {
      return this.items.shift();
    }
    return undefined;
  }

  front(): T | undefined {
    if (!this.isEmpty()) {
      return this.items[0];
    }
    return undefined;
  }

  size(): number {
    return this.items.length;
  }

  getAll(): T[] {
    return [...this.items];
  }
}

// ============================================================
// FAMILY CLASS
// ============================================================
class Family {
  id: number;
  queueNumber: string;
  arrivedAt: string;

  constructor(id: number) {
    this.id = id;
    this.queueNumber = `F-${String(id).padStart(3, "0")}`;
    const now = new Date();
    this.arrivedAt = `${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")}`;
  }
}

// ============================================================
// SHELTER CLASS
// ============================================================
class Shelter {
  id: number;
  name: string;
  capacity: number;
  queue: Queue<Family>;

  constructor(id: number, capacity: number) {
    this.id = id;
    this.name = `Shelter ${id}`;
    this.capacity = capacity;
    this.queue = new Queue<Family>();
  }

  isFull(): boolean {
    return this.queue.size() >= this.capacity;
  }

  admit(family: Family): boolean {
    if (this.isFull()) return false;
    this.queue.enqueue(family);
    return true;
  }

  release(): Family | undefined {
    return this.queue.dequeue();
  }

  occupancy(): number {
    return this.queue.size();
  }
}

// ============================================================
// SHELTER SYSTEM CLASS
// ============================================================
class ShelterSystem {
  shelters: Shelter[];
  private familyCounter: number = 1;
  log: string[] = [];

  constructor(numShelters: number, capacity: number) {
    this.shelters = Array.from(
      { length: numShelters },
      (_, i) => new Shelter(i + 1, capacity)
    );
  }

  registerFamily(): { family: Family; shelter: Shelter } | null {
    const family = new Family(this.familyCounter++);
    for (const shelter of this.shelters) {
      if (!shelter.isFull()) {
        shelter.admit(family);
        this.log.unshift(
          `[${family.arrivedAt}] ${family.queueNumber} → ${shelter.name}`
        );
        return { family, shelter };
      }
    }
    this.log.unshift(`[!] All shelters full — ${family.queueNumber} could not be admitted.`);
    this.familyCounter--;
    return null;
  }

  releaseFamily(shelterId: number): Family | null {
    const shelter = this.shelters.find((s) => s.id === shelterId);
    if (!shelter || shelter.queue.isEmpty()) return null;
    const family = shelter.release()!;
    this.log.unshift(
      `[${new Date().getHours()}:${String(new Date().getMinutes()).padStart(2,"0")}] ${family.queueNumber} released from ${shelter.name}`
    );
    return family;
  }

  allFull(): boolean {
    return this.shelters.every((s) => s.isFull());
  }
}

// ============================================================
// UI CONTROLLER
// ============================================================
const NUM_SHELTERS = 6;
const CAPACITY = 7;
const system = new ShelterSystem(NUM_SHELTERS, CAPACITY);

function render(): void {
  renderShelters();
  renderLog();
  renderStatus();
}

function renderShelters(): void {
  const grid = document.getElementById("shelter-grid")!;
  grid.innerHTML = "";

  for (const shelter of system.shelters) {
    const card = document.createElement("div");
    card.className = "shelter-card";
    if (shelter.isFull()) card.classList.add("full");

    const title = document.createElement("div");
    title.className = "shelter-title";
    title.textContent = shelter.name;

    const occupancy = document.createElement("div");
    occupancy.className = "shelter-occupancy";
    occupancy.textContent = `${shelter.occupancy()} / ${shelter.capacity}`;

    const slots = document.createElement("div");
    slots.className = "shelter-slots";

    const families = shelter.queue.getAll();
    for (let i = 0; i < shelter.capacity; i++) {
      const slot = document.createElement("div");
      slot.className = "slot";
      const family = families[i];
      if (family !== undefined) {
        slot.classList.add("occupied");
        if (i === 0) slot.classList.add("front");
        const tag = document.createElement("span");
        tag.className = "family-tag";
        tag.textContent = family.queueNumber;
        slot.appendChild(tag);
      }
      slots.appendChild(slot);
    }

    const btn = document.createElement("button");
    btn.className = "release-btn";
    btn.textContent = "Release Next";
    btn.disabled = shelter.queue.isEmpty();
    btn.onclick = () => {
      system.releaseFamily(shelter.id);
      render();
    };

    card.appendChild(title);
    card.appendChild(occupancy);
    card.appendChild(slots);
    card.appendChild(btn);
    grid.appendChild(card);
  }
}

function renderLog(): void {
  const logEl = document.getElementById("log")!;
  logEl.innerHTML = system.log
    .slice(0, 20)
    .map((entry) => `<div class="log-entry">${entry}</div>`)
    .join("");
}

function renderStatus(): void {
  const banner = document.getElementById("status-banner")!;
  const btn = document.getElementById("admit-btn") as HTMLButtonElement;
  if (system.allFull()) {
    banner.textContent = "⚠ NO CAPACITY — All shelters are full.";
    banner.className = "status-banner full";
    btn.disabled = true;
  } else {
    const free = system.shelters.filter((s) => !s.isFull()).length;
    banner.textContent = `✔ ${free} shelter(s) available`;
    banner.className = "status-banner ok";
    btn.disabled = false;
  }
}

document.getElementById("admit-btn")!.addEventListener("click", () => {
  system.registerFamily();
  render();
});

render();