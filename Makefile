# JSON Dev ToolKit - Docker Management
# Author: George Ignatius, DevOps Engineer
# Usage: make [target]

.PHONY: build run stop restart logs shell clean help

# Variables
IMAGE_NAME = json-toolbox
CONTAINER_NAME = json-toolbox
PORT = 8888

# Default target
.DEFAULT_GOAL := help

## Build the Docker image
build:
	docker build -t $(IMAGE_NAME):latest .

## Build without cache
build-fresh:
	docker build --no-cache -t $(IMAGE_NAME):latest .

## Run the container
run:
	docker run -d --name $(CONTAINER_NAME) -p $(PORT):80 $(IMAGE_NAME):latest
	@echo "JSON Toolbox is running at http://localhost:$(PORT)"

## Run using docker-compose
up:
	docker-compose up -d
	@echo "JSON Toolbox is running at http://localhost:$(PORT)"

## Stop and remove container
down:
	docker-compose down

## Stop the container
stop:
	docker stop $(CONTAINER_NAME) || true

## Remove the container
rm:
	docker rm $(CONTAINER_NAME) || true

## Restart the container
restart: stop rm run

## View container logs
logs:
	docker logs -f $(CONTAINER_NAME)

## Open shell in container
shell:
	docker exec -it $(CONTAINER_NAME) /bin/sh

## Check container status
status:
	@docker ps -a --filter name=$(CONTAINER_NAME) --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

## Health check
health:
	@curl -s http://localhost:$(PORT)/health && echo " - Container is healthy" || echo "Container is not responding"

## Clean up (stop, remove container and image)
clean: stop rm
	docker rmi $(IMAGE_NAME):latest || true
	@echo "Cleanup complete"

## Remove all unused Docker resources
prune:
	docker system prune -f

## Show image size
size:
	@docker images $(IMAGE_NAME) --format "{{.Repository}}:{{.Tag}} - {{.Size}}"

## Push to registry (update REGISTRY variable)
REGISTRY ?= docker.io
push:
	docker tag $(IMAGE_NAME):latest $(REGISTRY)/$(IMAGE_NAME):latest
	docker push $(REGISTRY)/$(IMAGE_NAME):latest

## Show help
help:
	@echo "JSON Dev ToolKit - Docker Management"
	@echo ""
	@echo "Usage: make [target]"
	@echo ""
	@echo "Targets:"
	@echo "  build        Build the Docker image"
	@echo "  build-fresh  Build without cache"
	@echo "  run          Run the container (docker run)"
	@echo "  up           Run using docker-compose"
	@echo "  down         Stop docker-compose"
	@echo "  stop         Stop the container"
	@echo "  rm           Remove the container"
	@echo "  restart      Restart the container"
	@echo "  logs         View container logs"
	@echo "  shell        Open shell in container"
	@echo "  status       Check container status"
	@echo "  health       Health check"
	@echo "  clean        Remove container and image"
	@echo "  prune        Clean up Docker resources"
	@echo "  size         Show image size"
	@echo "  help         Show this help"
	@echo ""
	@echo "Container will be available at: http://localhost:$(PORT)"

