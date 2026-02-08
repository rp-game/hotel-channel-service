#!/bin/bash

# API Gateway Contract JSDoc Generator
# This script helps automate the process of adding JSDoc comments to controllers

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC_DIR="$SCRIPT_DIR/../src"
REPORT_FILE="$SCRIPT_DIR/../CONTRACT_VERIFICATION_PROGRESS.md"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}API Gateway Contract JSDoc Generator${NC}"
echo "========================================"
echo ""

# Count total controllers and endpoints
total_controllers=$(find "$SRC_DIR" -name "*.controller.ts" | wc -l)
total_endpoints=$(rg --type ts "@(Get|Post|Put|Patch|Delete)\(" "$SRC_DIR" | wc -l)

echo "Total Controllers: $total_controllers"
echo "Total Endpoints: $total_endpoints"
echo ""

# Function to extract endpoint information
extract_endpoints() {
    local file=$1
    local controller_name=$(basename "$file" .controller.ts)

    echo -e "${YELLOW}Processing: $controller_name${NC}"

    # Extract HTTP methods and paths
    rg --type ts -A 5 "@(Get|Post|Put|Patch|Delete)\(" "$file" | \
        rg "(@Get|@Post|@Put|@Patch|@Delete)" | \
        head -10

    echo ""
}

# Function to check if JSDoc exists
check_jsdoc() {
    local file=$1
    local has_jsdoc=$(rg --type ts "/\*\*[\s\S]*?@endpoint" "$file" || echo "")

    if [ -z "$has_jsdoc" ]; then
        echo -e "${RED}❌ No JSDoc found${NC}"
        return 1
    else
        local count=$(echo "$has_jsdoc" | wc -l)
        echo -e "${GREEN}✅ Found $count JSDoc comments${NC}"
        return 0
    fi
}

# Function to extract NATS patterns from service file
extract_nats_patterns() {
    local service_file=$1

    if [ -f "$service_file" ]; then
        echo "NATS Patterns in $(basename "$service_file"):"
        rg "\.send<.*>\('" "$service_file" | \
            rg -o "'[a-z\.]+'[,)]" | \
            rg -o "[a-z\.]+" | \
            sort -u
        echo ""
    fi
}

# Main menu
main_menu() {
    echo "Select an option:"
    echo "1. List all controllers"
    echo "2. Check JSDoc status for all controllers"
    echo "3. Extract endpoint details for a controller"
    echo "4. Extract NATS patterns from service"
    echo "5. Generate progress report"
    echo "6. Exit"
    echo ""
    read -p "Enter option: " option

    case $option in
        1)
            echo -e "\n${GREEN}All Controllers:${NC}"
            find "$SRC_DIR" -name "*.controller.ts" | sort
            ;;
        2)
            echo -e "\n${GREEN}JSDoc Status:${NC}"
            for file in $(find "$SRC_DIR" -name "*.controller.ts" | sort); do
                controller_name=$(basename "$file" .controller.ts)
                echo -n "$controller_name: "
                check_jsdoc "$file"
            done
            ;;
        3)
            read -p "Enter controller name (e.g., auth): " ctrl_name
            file=$(find "$SRC_DIR" -name "${ctrl_name}.controller.ts" | head -1)
            if [ -f "$file" ]; then
                extract_endpoints "$file"
            else
                echo -e "${RED}Controller not found${NC}"
            fi
            ;;
        4)
            read -p "Enter service name (e.g., auth): " svc_name
            file=$(find "$SRC_DIR" -name "${svc_name}.service.ts" | head -1)
            if [ -f "$file" ]; then
                extract_nats_patterns "$file"
            else
                echo -e "${RED}Service not found${NC}"
            fi
            ;;
        5)
            generate_progress_report
            ;;
        6)
            exit 0
            ;;
        *)
            echo -e "${RED}Invalid option${NC}"
            ;;
    esac

    echo ""
    read -p "Press Enter to continue..."
    echo ""
    main_menu
}

# Function to generate progress report
generate_progress_report() {
    echo -e "${GREEN}Generating progress report...${NC}"

    {
        echo "# Contract Verification Progress Report"
        echo "Generated: $(date +%Y-%m-%d\ %H:%M:%S)"
        echo ""
        echo "## Summary"
        echo "- Total Controllers: $total_controllers"
        echo "- Total Endpoints: $total_endpoints"
        echo ""
        echo "## Controller Status"
        echo ""
        echo "| Controller | JSDoc Status | Endpoints | Service File |"
        echo "|------------|--------------|-----------|--------------|"

        for ctrl_file in $(find "$SRC_DIR" -name "*.controller.ts" | sort); do
            ctrl_name=$(basename "$ctrl_file" .controller.ts)
            service_file=$(dirname "$ctrl_file")/"${ctrl_name}.service.ts"
            endpoints=$(rg --type ts "@(Get|Post|Put|Patch|Delete)\(" "$ctrl_file" | wc -l)

            if check_jsdoc "$ctrl_file" > /dev/null 2>&1; then
                status="✅ Complete"
            else
                status="⏳ Pending"
            fi

            if [ -f "$service_file" ]; then
                svc_status="✅"
            else
                svc_status="❌"
            fi

            echo "| $ctrl_name | $status | $endpoints | $svc_status |"
        done

        echo ""
        echo "## Next Steps"
        echo "1. Focus on controllers marked as ⏳ Pending"
        echo "2. Verify NATS patterns in service files"
        echo "3. Cross-check against openapi.json"

    } > "$REPORT_FILE"

    echo -e "${GREEN}✅ Report generated: $REPORT_FILE${NC}"
}

# Run main menu
main_menu
