"""Seeded CloudTrail recovery memory, Terraform snapshots, and initial incident state."""

from typing import Any

# Historical Terraform state snapshot at INC-1187 resolution (5 months ago)
TERRAFORM_SNAPSHOT_INC_1187: dict[str, Any] = {
    "aws_lambda_function": {
        "checkout_api": {
            "function_name": "checkout-api",
            "runtime": "python3.12",
            "memory_size": 512,
            "timeout": 10,
            "reserved_concurrent_executions": 50,
        }
    },
    "aws_db_instance": {
        "main": {
            "identifier": "checkout-main-db",
            "engine": "postgres",
            "instance_class": "db.t3.medium",
        }
    },
}

# Current Terraform state snapshot (modules/checkout/main.tf)
TERRAFORM_SNAPSHOT_CURRENT: dict[str, Any] = {
    "aws_lambda_function": {
        "checkout_api": {
            "function_name": "checkout-api",
            "runtime": "python3.12",
            "memory_size": 1024,
            "timeout": 10,
            "reserved_concurrent_executions": 50,
        }
    },
    "aws_db_instance": {
        "main": {
            "identifier": "checkout-main-db",
            "engine": "postgres",
            "instance_class": "db.m5.large",
        }
    },
    "aws_security_group_rule": {
        "cache_ingress": {
            "type": "ingress",
            "from_port": 6379,
            "to_port": 6379,
            "protocol": "tcp",
            "cidr_blocks": ["10.0.0.0/16"],
        }
    },
}

# Historical incidents mined from CloudTrail
# Feature vector: [error_rate_pct, p95_latency_s, throttle_ratio, is_checkout_api, is_db_pool]
HISTORICAL_INCIDENTS: list[dict[str, Any]] = [
    {
        "incident_id": "INC-1187",
        "title": "checkout-api Lambda concurrency exhaustion 5xx spike",
        "service": "checkout-api",
        "age_label": "5 months ago",
        "vector": [13.5, 2.6, 0.88, 1.0, 0.2],
        "cloudtrail_action": "lambda:PutFunctionConcurrency",
        "resolution_summary": "Raise reserved concurrency 50 to 120",
        "description": "Same recovery action engineers used on INC-1187. Passed 3 of 3 checks in the sandbox before reaching you.",
        "aws_cli_command": (
            "aws lambda put-function-concurrency \\\n"
            "  --function-name checkout-api \\\n"
            "  --reserved-concurrent-executions 120"
        ),
        "parameters": {
            "function_name": "checkout-api",
            "reserved_concurrent_executions": 120,
            "broken_concurrency": 50,
        },
        "terraform_snapshot": TERRAFORM_SNAPSHOT_INC_1187,
        "success_rate": 0.96,
        "last_used": "5 months ago",
    },
    {
        "incident_id": "INC-1042",
        "title": "payment-gateway RDS connection pool saturation",
        "service": "payment-gateway",
        "age_label": "7 months ago",
        "vector": [9.4, 3.4, 0.35, 0.1, 0.95],
        "cloudtrail_action": "rds:ModifyDBInstance",
        "resolution_summary": "Increase RDS max_connections parameter group",
        "description": "Adjusted RDS parameter group connection cap and recycled idle pool.",
        "aws_cli_command": (
            "aws rds modify-db-parameter-group \\\n"
            "  --db-parameter-group-name prod-pg15 \\\n"
            "  --parameters ParameterName=max_connections,ParameterValue=300,ApplyMethod=immediate"
        ),
        "parameters": {
            "db_parameter_group_name": "prod-pg15",
            "max_connections": 300,
        },
        "terraform_snapshot": TERRAFORM_SNAPSHOT_INC_1187,
        "success_rate": 0.89,
        "last_used": "7 months ago",
    },
    {
        "incident_id": "INC-0985",
        "title": "inventory-sync SQS dead-letter queue backlog",
        "service": "inventory-sync",
        "age_label": "9 months ago",
        "vector": [4.2, 1.1, 0.15, 0.0, 0.1],
        "cloudtrail_action": "sqs:StartMessageMoveTask",
        "resolution_summary": "Redrive DLQ messages and scale consumer batch size",
        "description": "Initiated SQS DLQ redrive after downstream cache warmup.",
        "aws_cli_command": (
            "aws sqs start-message-move-task \\\n"
            "  --source-arn arn:aws:sqs:us-east-1:849238104491:inventory-dlq"
        ),
        "parameters": {
            "queue_name": "inventory-dlq",
            "batch_size": 25,
        },
        "terraform_snapshot": TERRAFORM_SNAPSHOT_INC_1187,
        "success_rate": 0.92,
        "last_used": "9 months ago",
    },
]

BASE_INDEXED_CLOUDTRAIL_ACTIONS = 128

AST_DIFF_PREVIEW = """# 1. Lambda memory configuration changed 3 weeks ago
resource "aws_lambda_function" "checkout_api" {
- memory_size = 512
+ memory_size = 1024
  timeout     = 10
}

# 2. Database cluster scale-up
resource "aws_db_instance" "main" {
- instance_class = "db.t3.medium"
+ instance_class = "db.m5.large"
}

# 3. New ElastiCache security group ingress added
+ resource "aws_security_group_rule" "cache_ingress" {
+   type        = "ingress"
+   from_port   = 6379
+   to_port     = 6379
+   protocol    = "tcp"
+   cidr_blocks = ["10.0.0.0/16"]
+ }"""
