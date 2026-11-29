# Current Production Infrastructure (modules/checkout/main.tf)

resource "aws_lambda_function" "checkout_api" {
  function_name                  = "checkout-api"
  runtime                        = "python3.12"
  memory_size                    = 1024
  timeout                        = 10
  reserved_concurrent_executions = 50
}

resource "aws_db_instance" "main" {
  identifier     = "checkout-main-db"
  engine         = "postgres"
  instance_class = "db.m5.large"
}

resource "aws_security_group_rule" "cache_ingress" {
  type        = "ingress"
  from_port   = 6379
  to_port     = 6379
  protocol    = "tcp"
  cidr_blocks = ["10.0.0.0/16"]
}
