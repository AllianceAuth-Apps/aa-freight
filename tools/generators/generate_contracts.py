"""Generate random contracts for testing and load testing.

Needs at least 2 characters whose corporations also exist in Alliance Auth.
"""

import argparse
import datetime as dt
import random

from app_utils.scripts import start_django

start_django()

DEFAULT_COUNT = 100
GURISTAS_CORPORATION_ID = 1000127
JITA_44_ID = 60003760
AMARR_ID = 60008494


def main(count: int):
    from django.utils.timezone import now

    from allianceauth.eveonline.models import EveCharacter, EveCorporationInfo

    from freight.models import Contract, ContractHandler, EveEntity, Location, Pricing

    # status: weight
    statuses = {
        Contract.Status.OUTSTANDING: 4,
        Contract.Status.IN_PROGRESS: 2,
        Contract.Status.FINISHED: 10,
        Contract.Status.FAILED: 1,
    }

    corporations = {obj.corporation_id: obj for obj in EveCorporationInfo.objects.all()}
    characters = list(EveCharacter.objects.filter(corporation_id__in=corporations))
    if len(characters) < 2:
        raise RuntimeError(
            "Need at least 2 EveCharacters with the related EveCorporationInfo."
        )

    handler = ContractHandler.objects.first()
    if not handler:
        organization, _ = EveEntity.objects.get_or_create_esi(
            id=GURISTAS_CORPORATION_ID
        )
        handler = ContractHandler.objects.create(organization=organization)

    jita, _ = Location.objects.get_or_create_esi(token=None, location_id=JITA_44_ID)
    amarr, _ = Location.objects.get_or_create_esi(token=None, location_id=AMARR_ID)
    # Keeps an existing pricing, as it might not be a generated one
    Pricing.objects.get_or_create(
        start_location=jita,
        end_location=amarr,
        defaults={
            "price_base": 200_000_000,
            "volume_max": 320_000,
            "days_to_expire": 14,
            "days_to_complete": 3,
            "details": "GENERATED PRICING FOR TESTING",
        },
    )

    def build_contract(contract_id: int) -> Contract:
        issuer, acceptor = random.sample(characters, 2)
        status = random.choices(list(statuses), list(statuses.values()))[0]
        is_open = status in {Contract.Status.OUTSTANDING, Contract.Status.IN_PROGRESS}
        max_age_hours = 48 if is_open else 60 * 24
        date_issued = now() - dt.timedelta(hours=random.randint(24, max_age_hours))
        contract = Contract(
            handler=handler,
            contract_id=contract_id,
            collateral=random.randint(1_000_000_000, 5_000_000_000),
            date_expired=date_issued + dt.timedelta(days=14),
            date_issued=date_issued,
            days_to_complete=3,
            end_location=amarr,
            for_corporation=False,
            issuer=issuer,
            issuer_corporation=corporations[issuer.corporation_id],
            reward=random.randint(100_000_000, 500_000_000),
            start_location=jita,
            status=status,
            title="GENERATED CONTRACT",
            volume=random.randint(10_000, 300_000),
        )
        if status != Contract.Status.OUTSTANDING:
            contract.acceptor = acceptor
            contract.acceptor_corporation = corporations[acceptor.corporation_id]
            contract.date_accepted = date_issued + dt.timedelta(hours=3)
        if status == Contract.Status.FINISHED:
            contract.date_completed = date_issued + dt.timedelta(
                hours=random.randint(4, 23)
            )
        return contract

    print(f"Generating {count} contracts...")
    used_ids = set(handler.contracts.values_list("contract_id", flat=True))
    new_ids = set()
    while len(new_ids) < count:
        contract_id = random.randint(100_000_000, 200_000_000)
        if contract_id not in used_ids:
            new_ids.add(contract_id)
    Contract.objects.bulk_create(map(build_contract, new_ids), batch_size=500)
    Contract.objects.update_pricing()
    print(f"{count} contracts generated.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--count",
        type=int,
        default=DEFAULT_COUNT,
        help="number of contracts to generate (default: %(default)s)",
    )
    main(parser.parse_args().count)
