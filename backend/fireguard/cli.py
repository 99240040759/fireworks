"""Local administrator provisioning CLI. Passwords and device secrets are prompted, never seeded."""
import argparse
import getpass
import json
import re
import secrets
from .db import Store, uid
from .domain import Reject, add_worker_account, require, validate_password
from .nodes import register_node


def main():
    p = argparse.ArgumentParser()
    sub = p.add_subparsers(dest="cmd", required=True)

    a = sub.add_parser("create-admin")
    a.add_argument("username")
    a.add_argument("--alias", required=True)
    a.add_argument("--role", choices=["supervisor", "coordinator", "operator", "viewer"], default="supervisor")

    a = sub.add_parser("create-worker-account")
    a.add_argument("worker_id")
    a.add_argument("username")

    a = sub.add_parser("policy")
    a.add_argument("path")

    a = sub.add_parser("register-node")
    a.add_argument("id")
    a.add_argument(
        "kind",
        choices=["worker", "environment", "muster", "camera_ppe", "camera_count", "scanner", "other"],
    )
    a.add_argument("--name", required=True)

    sub.add_parser("list-workers")
    sub.add_parser("new-token")

    args = p.parse_args()
    if args.cmd == "new-token":
        print(secrets.token_urlsafe(24))
        return

    store = Store()
    with store.tx() as c:
        if args.cmd == "create-admin":
            require(re.fullmatch(r"[A-Za-z0-9_.-]{3,64}", args.username) is not None, "Invalid username.")
            pw = getpass.getpass("New staff password (12+ characters): ")
            require(pw == getpass.getpass("Confirm password: "), "Passwords differ.")
            c.execute(
                "INSERT INTO users VALUES(?,?,?,?,?,NULL)",
                (uid(), args.username.lower(), args.alias, args.role, validate_password(pw)),
            )
            print(f"{args.role.capitalize()} account created.")

        elif args.cmd == "create-worker-account":
            pw = getpass.getpass("Worker password (12+ characters): ")
            require(pw == getpass.getpass("Confirm password: "), "Passwords differ.")
            add_worker_account(c, args.worker_id, args.username, pw)
            print("Worker portal account created.")

        elif args.cmd == "policy":
            with open(args.path, encoding="utf-8") as f:
                policy = json.load(f)
            require(isinstance(policy.get("version"), str) and 0 < len(policy["version"]) <= 100, "Policy version required.")
            items = policy.get("items")
            require(
                isinstance(items, list)
                and 1 <= len(items) <= 20
                and all(
                    isinstance(i, dict)
                    and isinstance(i.get("id"), str)
                    and isinstance(i.get("label"), str)
                    and 0 < len(i["id"]) <= 100
                    and 0 < len(i["label"]) <= 200
                    for i in items
                ),
                "Reviewed policy items required.",
            )
            require(len({i["id"] for i in items}) == len(items), "Duplicate checklist IDs.")
            Store.set(c, "policy", policy)
            Store.add_audit(c, "local administrator", "policy.configure", "policy", policy["version"], "Checklist policy configured.")
            print("Policy saved.")

        elif args.cmd == "register-node":
            require(re.fullmatch(r"[A-Za-z0-9_-]{3,64}", args.id) is not None, "Invalid node ID.")
            secret = getpass.getpass("Node secret (16+ characters; generated if blank): ") or secrets.token_urlsafe(32)
            register_node(c, args.id, args.name, args.kind, secret)
            print("Node registered. Store this credential securely in local node configuration:", secret)

        elif args.cmd == "list-workers":
            for w in Store.all(c, "workers"):
                print(w["id"], w["alias"], "active" if w["active"] else "inactive")


if __name__ == "__main__":
    try:
        main()
    except Reject as e:
        raise SystemExit(e.detail)
