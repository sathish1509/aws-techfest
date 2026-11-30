"""Shared boto3 client factory for real AWS integrations."""

from typing import Any
import boto3

from app.config import Settings


def build_boto3_client(service_name: str, settings: Settings) -> Any:
    """Create a boto3 client using explicit env keys if provided, else default credential chain."""
    kwargs: dict[str, Any] = {"region_name": settings.aws_region}
    if settings.aws_access_key_id and settings.aws_secret_access_key:
        kwargs["aws_access_key_id"] = settings.aws_access_key_id
        kwargs["aws_secret_access_key"] = settings.aws_secret_access_key
    return boto3.client(service_name, **kwargs)


def build_boto3_resource(service_name: str, settings: Settings) -> Any:
    """Create a boto3 resource using explicit env keys if provided, else default credential chain."""
    kwargs: dict[str, Any] = {"region_name": settings.aws_region}
    if settings.aws_access_key_id and settings.aws_secret_access_key:
        kwargs["aws_access_key_id"] = settings.aws_access_key_id
        kwargs["aws_secret_access_key"] = settings.aws_secret_access_key
    return boto3.resource(service_name, **kwargs)
