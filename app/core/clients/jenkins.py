import time
from typing import Any

import requests

from core.clients.base import BaseClient


class JenkinsClient(BaseClient):
    _CACHE_KEY = "jenkins"

    def __init__(self, base_url: str, username: str, token: str):
        self.base_url = base_url.rstrip("/")
        self.username = username
        self.token = token
        self.last_check_detail: str = ""

    def _auth(self) -> tuple[str, str]:
        return self.username, self.token

    def _crumb_headers(self) -> dict[str, str]:
        try:
            response = requests.get(
                f"{self.base_url}/crumbIssuer/api/json", auth=self._auth(), timeout=10
            )

            if response.status_code != 200:
                return {}

            data = response.json()
            return {data["crumbRequestField"]: data["crumb"]}

        except requests.RequestException:
            return {}

    @property
    def _current_value(self) -> str:
        return f"{self.base_url}:{self.username}:{self.token}"

    def _test_connection(self) -> bool:
        try:
            response = requests.get(f"{self.base_url}/api/json", auth=self._auth(), timeout=10)
            self.last_check_detail = f"HTTP {response.status_code} {response.reason}".rstrip()
            return response.status_code == 200

        except requests.RequestException as exc:
            self.last_check_detail = str(exc)
            return False

    def trigger_build(self, job_name: str, params: dict[str, str]) -> str:
        response = requests.post(
            f"{self.base_url}/job/{job_name}/buildWithParameters",
            params=params,
            auth=self._auth(),
            headers=self._crumb_headers(),
            timeout=15,
        )

        response.raise_for_status()

        return response.headers["Location"]

    def resolve_build_number(
        self, queue_item_url: str, poll_seconds: float = 2.0, timeout_seconds: float = 300.0
    ) -> int:
        deadline = time.monotonic() + timeout_seconds
        queue_api_url = queue_item_url.rstrip("/") + "/api/json"

        while True:
            response = requests.get(queue_api_url, auth=self._auth(), timeout=15)
            response.raise_for_status()
            executable = response.json().get("executable")

            if executable and "number" in executable:
                return executable["number"]

            if time.monotonic() > deadline:
                raise TimeoutError(
                    f"Queue item did not resolve to a build number within "
                    f"{timeout_seconds}s: {queue_item_url}"
                )
            time.sleep(poll_seconds)

    def get_build_status(self, job_name: str, build_number: int) -> dict:
        response = requests.get(
            f"{self.base_url}/job/{job_name}/{build_number}/api/json",
            auth=self._auth(),
            timeout=15,
        )
        response.raise_for_status()

        data = response.json()

        return {"building": data.get("building", False), "result": data.get("result")}

    def trigger_promotion(self, job_name: str, build_number: int, promotion_name: str) -> None:
        response = requests.post(
            f"{self.base_url}/job/{job_name}/{build_number}/promotion/forcePromotion",
            params={"name": promotion_name},
            auth=self._auth(),
            headers=self._crumb_headers(),
            timeout=15,
        )

        response.raise_for_status()

    def promotion_exists(self, job_name: str, build_number: int, promotion_name: str) -> bool:
        return self._get_latest_promotion(job_name, build_number, promotion_name) is not None

    def get_promotion_status(self, job_name: str, build_number: int, promotion_name: str) -> dict:
        latest = self._get_latest_promotion(job_name, build_number, promotion_name)

        if latest is not None:
            return {"building": latest.get("building"), "result": latest.get("result")}

        return {"building": False, "result": None}

    def list_job_names(self) -> list[str]:
        response = requests.get(
            f"{self.base_url}/api/json",
            params={"tree": "jobs[name]"},
            auth=self._auth(),
            timeout=15,
        )
        response.raise_for_status()

        return [job["name"] for job in response.json().get("jobs", [])]

    def get_job_definition(self, job_name: str) -> dict:
        response = requests.get(
            f"{self.base_url}/job/{job_name}/api/json",
            params={
                "tree": "property[parameterDefinitions[name,type,defaultParameterValue[name,value],choices]]"
            },
            auth=self._auth(),
            timeout=15,
        )
        response.raise_for_status()

        parameters = []
        unsupported_parameters = []

        for job_property in response.json().get("property", []):
            for raw_parameter_definition in job_property.get("parameterDefinitions", []):
                parameter = self._parse_parameter_definition(raw_parameter_definition)

                if parameter is None:
                    unsupported_parameters.append(raw_parameter_definition["name"])
                else:
                    parameters.append(parameter)

        return {
            "parameters": parameters,
            "unsupported_parameters": unsupported_parameters,
            "promotions": self._list_job_promotion_names(job_name),
        }

    def _list_job_promotion_names(self, job_name: str) -> list[str]:
        response = requests.get(
            f"{self.base_url}/job/{job_name}/promotion/api/json",
            params={"tree": "processes[name]"},
            auth=self._auth(),
            timeout=15,
        )

        if response.status_code == 404:
            return []

        response.raise_for_status()

        return [promotion["name"] for promotion in response.json().get("processes", [])]

    def _get_latest_promotion(self, job_name: str, build_number: int, promotion_name: str) -> dict | None:
        response = requests.get(
            f"{self.base_url}/job/{job_name}/{build_number}/api/json",
            params={"tree": "actions[promotions[name,promotionBuilds[result,building]]]"},
            auth=self._auth(),
            timeout=15,
        )

        response.raise_for_status()

        for action in response.json().get("actions", []):
            for promotion in action.get("promotions", []):
                if promotion.get("name") == promotion_name and promotion.get("promotionBuilds"):
                    return promotion["promotionBuilds"][0]

        return None

    @staticmethod
    def _parse_parameter_definition(raw_definition: dict[str, Any]) -> dict | None:
        default_value = (raw_definition.get("defaultParameterValue") or {}).get("value") or ""
        parameter_type = None
        dropdown_options = []

        match raw_definition.get("type"):
            case "BooleanParameterDefinition":
                parameter_type = "boolean"
                default_value = "true" if default_value else "false"
            case "ChoiceParameterDefinition":
                parameter_type = "dropdown"
                dropdown_options = raw_definition.get("choices", [])
            case "StringParameterDefinition" | "TextParameterDefinition":
                parameter_type = "string"
            case _:
                return None

        return {
            "name": raw_definition["name"],
            "type": parameter_type,
            "default": str(default_value),
            "dropdown_options": dropdown_options,
        }
