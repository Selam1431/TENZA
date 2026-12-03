import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.catalog import get_catalog
from app.llm import LLMProvider
from app.main import app, get_llm, get_menu_client
from app.menu import Menu

FIXTURE = json.loads((Path(__file__).parent / "fixtures" / "menu.json").read_text())


class FixedMenuClient:
    def __init__(self, menu=None, fail=False):
        self.menu = menu or Menu.from_api(FIXTURE, get_catalog())
        self.fail = fail

    def get(self):
        if self.fail:
            from app.menu import MenuUnavailable
            raise MenuUnavailable("The TENZA menu could not be loaded from the backend")
        return self.menu


@pytest.fixture
def menu():
    return Menu.from_api(FIXTURE, get_catalog())


@pytest.fixture
def catalog():
    return get_catalog()


@pytest.fixture
def client():
    app.dependency_overrides[get_menu_client] = lambda: FixedMenuClient()
    app.dependency_overrides[get_llm] = lambda: LLMProvider()  # rule-based by default in tests
    yield TestClient(app)
    app.dependency_overrides.clear()
