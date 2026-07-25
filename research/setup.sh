#!/bin/bash

# Edge Cache RL Project - Automated Setup Script

echo "======================================"
echo " Edge Cache RL - Setup"
echo "======================================"

# Check Python version
echo ""
echo "Checking Python version..."
python3 --version

if [ $? -ne 0 ]; then
    echo "❌ Error: Python 3 not found. Please install Python 3.8+"
    exit 1
fi

# Create virtual environment
echo ""
echo "Creating virtual environment..."
python3 -m venv venv

if [ $? -ne 0 ]; then
    echo "❌ Error: Failed to create virtual environment"
    exit 1
fi

# Activate virtual environment
echo ""
echo "Activating virtual environment..."
source venv/bin/activate

# Upgrade pip
echo ""
echo "Upgrading pip..."
pip install --upgrade pip

# Install dependencies
echo ""
echo "Installing dependencies..."
pip install -r requirements.txt

if [ $? -ne 0 ]; then
    echo "❌ Error: Failed to install dependencies"
    exit 1
fi

# Create __init__.py files
echo ""
echo "Setting up Python packages..."
touch src/__init__.py
touch src/policies/__init__.py
touch experiments/__init__.py

# Verify installation
echo ""
echo "Verifying installation..."
python -c "import numpy; import matplotlib; import scipy; import tqdm; print('✅ All dependencies installed successfully')"

echo ""
echo "======================================"
echo " ✅ Setup Complete!"
echo "======================================"
echo ""
echo "Next steps:"
echo "  1. Activate environment: source venv/bin/activate"
echo "  2. Run experiment: cd experiments && python run_comparison.py"
echo ""
