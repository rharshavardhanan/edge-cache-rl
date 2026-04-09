from __future__ import annotations

import os
import sys
from dataclasses import dataclass
from typing import Any, Dict

from fastapi import FastAPI, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field


ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC_DIR = os.path.join(ROOT_DIR, "src")
if SRC_DIR not in sys.path:
    sys.path.insert(0, SRC_DIR)

from cache_simulator import CacheSimulator
from policies.adaptive_rl_agent import AdaptiveRLAgent
from policies.asRL import ActionSpaceRL
from policies.lfu import LFU
from policies.lru import LRU


@dataclass
class PolicyRuntime:
    name: str
    simulator: CacheSimulator
    policy: Any


class RequestPayload(BaseModel):
    content_id: int = Field(..., ge=0)


class ResetPayload(BaseModel):
    capacity: int = Field(125, ge=1, le=100000)


class EdgeCacheDemo:
    def __init__(self, capacity: int = 125):
        self.capacity = capacity
        self._runtimes: Dict[str, PolicyRuntime] = {}
        self._build_runtimes()

    def _build_runtimes(self) -> None:
        self._runtimes = {
            "LRU": PolicyRuntime("LRU", CacheSimulator(self.capacity), LRU()),
            "LFU": PolicyRuntime("LFU", CacheSimulator(self.capacity), LFU()),
            "Adaptive-RL": PolicyRuntime(
                "Adaptive-RL",
                CacheSimulator(self.capacity),
                AdaptiveRLAgent(
                    learning_rate=0.12,
                    initial_recency_weight=0.55,
                    initial_frequency_weight=0.45,
                ),
            ),
            "AS-RL": PolicyRuntime(
                "AS-RL",
                CacheSimulator(self.capacity),
                ActionSpaceRL(
                    learning_rate=0.2,
                    discount=0.0,
                    epsilon=0.15,
                    decision_interval=200,
                    hit_window=400,
                    seed=42,
                ),
            ),
        }

    def reset(self, capacity: int | None = None) -> None:
        if capacity is not None:
            self.capacity = capacity
        self._build_runtimes()

    def process_request(self, content_id: int) -> Dict[str, Any]:
        per_policy: Dict[str, Dict[str, Any]] = {}
        for name, runtime in self._runtimes.items():
            result, latency = runtime.simulator.request(content_id, runtime.policy)
            per_policy[name] = {
                "result": result,
                "latency_ms": latency,
            }
        return {
            "content_id": content_id,
            "per_policy": per_policy,
            "summary": self.summary(),
        }

    def summary(self) -> Dict[str, Any]:
        data: Dict[str, Any] = {"capacity": self.capacity, "policies": {}}
        for name, runtime in self._runtimes.items():
            sim = runtime.simulator
            entry: Dict[str, Any] = {
                "requests": sim.total_hits + sim.total_misses,
                "hits": sim.total_hits,
                "misses": sim.total_misses,
                "hit_rate": sim.get_hit_rate(),
                "avg_latency_ms": sim.get_average_latency(),
                "cache_size": len(sim.cache),
            }
            if hasattr(runtime.policy, "get_stats"):
                entry["rl_stats"] = runtime.policy.get_stats()
            data["policies"][name] = entry
        return data


app = FastAPI(title="Edge Cache Live Demo", version="1.0.0")
app.mount("/static", StaticFiles(directory=os.path.join(ROOT_DIR, "demo_app", "static")), name="static")

demo = EdgeCacheDemo(capacity=125)


@app.get("/", response_class=HTMLResponse)
def dashboard_page() -> str:
    with open(os.path.join(ROOT_DIR, "demo_app", "static", "dashboard.html"), "r", encoding="utf-8") as f:
        return f.read()


@app.get("/client", response_class=HTMLResponse)
def client_page() -> str:
    with open(os.path.join(ROOT_DIR, "demo_app", "static", "client.html"), "r", encoding="utf-8") as f:
        return f.read()


@app.get("/api/summary")
def api_summary() -> Dict[str, Any]:
    return demo.summary()


@app.post("/api/request")
def api_request(payload: RequestPayload) -> Dict[str, Any]:
    return demo.process_request(payload.content_id)


@app.post("/api/reset")
def api_reset(payload: ResetPayload) -> Dict[str, Any]:
    if payload.capacity <= 0:
        raise HTTPException(status_code=400, detail="capacity must be >= 1")
    demo.reset(capacity=payload.capacity)
    return {"ok": True, "summary": demo.summary()}
