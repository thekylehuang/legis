{
  description = "Legis";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs = { self, nixpkgs, flake-utils }:
    flake-utils.lib.eachDefaultSystem (system:
      let
        pkgs = nixpkgs.legacyPackages.${system};

        webTools = with pkgs; [
          nodejs_24
          pnpm

          typescript
          typescript-language-server
          tailwindcss-language-server
        ];
      in {
        devShells.default = pkgs.mkShellNoCC {
          packages = webTools;
        };
      }
    );
}
