# Flashcard 1: Deformation Gradient in Cylindrical Coordinates

**Q:** Given position $\vec{X}_0 = r_0\,\vec{e}_r(\theta_0) + z_0\,\vec{e}_z$ and displacement $\vec{u} = Uz_0 r_0\,\vec{e}_\theta + Uz_0 R\,\vec{e}_z$, what is the deformation gradient $\mathbf{F}$?

(A) $\mathbf{F} = \mathbf{I} + U(z_0\,\vec{e}_\theta\vec{e}_r + r_0\,\vec{e}_\theta\vec{e}_z + R\,\vec{e}_z\vec{e}_z)$
(B) $\mathbf{F} = \mathbf{I} + U(z_0(\vec{e}_\theta\vec{e}_r + \vec{e}_r\vec{e}_\theta) + r_0\,\vec{e}_\theta\vec{e}_z + R\,\vec{e}_z\vec{e}_z)$
(C) $\mathbf{F} = \mathbf{I} + U(z_0(\vec{e}_\theta\vec{e}_r - \vec{e}_r\vec{e}_\theta) + r_0\,\vec{e}_\theta\vec{e}_z + R\,\vec{e}_z\vec{e}_z)$
(D) $\mathbf{F} = \mathbf{I} + U(z_0\,\vec{e}_\theta\vec{e}_r + r_0(\vec{e}_\theta\vec{e}_z + \vec{e}_z\vec{e}_\theta) + R\,\vec{e}_z\vec{e}_z)$
(E) $\mathbf{F} = \mathbf{I} + U(z_0\,\vec{e}_\theta\vec{e}_r + r_0(\vec{e}_\theta\vec{e}_z - \vec{e}_z\vec{e}_\theta) + R\,\vec{e}_z\vec{e}_z)$

**Correct:** (C)

**Explanation:** Compute $\vec{\nabla}_0\vec{u}$ using the cylindrical gradient operator. The key trap: when differentiating with respect to $\theta_0$, the basis vector $\vec{e}_\theta$ itself depends on $\theta$ via $\frac{\partial \vec{e}_\theta}{\partial \theta} = -\vec{e}_r$. This generates the antisymmetric term $\vec{e}_\theta\vec{e}_r - \vec{e}_r\vec{e}_\theta$ after transposing. Forgetting this basis-vector derivative is the most common mistake.

---

# Flashcard 2: Strain Tensor from Given F

**Q:** Given $\mathbf{F} = \vec{e}_r\vec{e}_r + \frac{U}{R}\vec{e}_\theta\vec{e}_r + \vec{e}_\theta\vec{e}_\theta + \vec{e}_z\vec{e}_z$, what is the infinitesimal strain tensor $\boldsymbol{\varepsilon}$?

(A) $\boldsymbol{\varepsilon} = \frac{1}{2}\left(\vec{e}_r\vec{e}_r + \frac{U}{R}\vec{e}_\theta\vec{e}_r + \vec{e}_\theta\vec{e}_\theta + \vec{e}_z\vec{e}_z\right)$
(B) $\boldsymbol{\varepsilon} = \vec{e}_r\vec{e}_r + \frac{1}{2}\frac{U}{R}\vec{e}_\theta\vec{e}_r + \vec{e}_\theta\vec{e}_\theta + \vec{e}_z\vec{e}_z$
(C) $\boldsymbol{\varepsilon} = \frac{1}{2}\frac{U}{R}(\vec{e}_\theta\vec{e}_r + \vec{e}_r\vec{e}_\theta) + \vec{e}_r\vec{e}_r + \vec{e}_\theta\vec{e}_\theta + \vec{e}_z\vec{e}_z$
(D) $\boldsymbol{\varepsilon} = \frac{1}{2}\frac{U}{R}(\vec{e}_\theta\vec{e}_r + \vec{e}_r\vec{e}_\theta)$
(E) $\boldsymbol{\varepsilon} = \frac{1}{2}\frac{U}{R}\vec{e}_\theta\vec{e}_r$

**Correct:** (D)

**Explanation:** First subtract $\mathbf{I}$ from $\mathbf{F}$ to get $(\vec{\nabla}\vec{u})^T = \frac{U}{R}\vec{e}_\theta\vec{e}_r$. Then transpose to get $\vec{\nabla}\vec{u} = \frac{U}{R}\vec{e}_r\vec{e}_\theta$. The strain is the symmetric part: $\boldsymbol{\varepsilon} = \frac{1}{2}(\vec{\nabla}\vec{u} + (\vec{\nabla}\vec{u})^T)$. Options (A)-(C) incorrectly keep the identity tensor — strain measures deviation from the undeformed state, so $\mathbf{I}$ cancels out.

---

# Flashcard 3: Rotation Tensor from Given F

**Q:** For the same $\mathbf{F} = \vec{e}_r\vec{e}_r + \frac{U}{R}\vec{e}_\theta\vec{e}_r + \vec{e}_\theta\vec{e}_\theta + \vec{e}_z\vec{e}_z$, what is the infinitesimal rotation tensor $\boldsymbol{\omega}$?

(A) $\boldsymbol{\omega} = \frac{1}{2}\frac{U}{R}(\vec{e}_\theta\vec{e}_r + \vec{e}_r\vec{e}_\theta)$
(B) $\boldsymbol{\omega} = \frac{1}{2}\frac{U}{R}\vec{e}_\theta\vec{e}_r$
(C) $\boldsymbol{\omega} = -\frac{1}{2}\frac{U}{R}\vec{e}_\theta\vec{e}_r$
(D) $\boldsymbol{\omega} = \frac{1}{2}\frac{U}{R}(\vec{e}_\theta\vec{e}_r - \vec{e}_r\vec{e}_\theta)$
(E) $\boldsymbol{\omega} = \frac{1}{2}\frac{U}{R}(\vec{e}_r\vec{e}_\theta - \vec{e}_\theta\vec{e}_r)$

**Correct:** (D)

**Explanation:** The formula sheet gives $\boldsymbol{\omega} = -\frac{1}{2}(\vec{\nabla}\vec{u} - (\vec{\nabla}\vec{u})^T)$. Watch the minus sign out front. $\vec{\nabla}\vec{u} - (\vec{\nabla}\vec{u})^T = \frac{U}{R}(\vec{e}_r\vec{e}_\theta - \vec{e}_\theta\vec{e}_r)$. Multiply by $-\frac{1}{2}$ and you get option (D). Option (A) is the symmetric part (that's strain, not rotation). Option (E) has the wrong sign.

---

# Flashcard 4: Traction Continuity Across an Interface

**Q:** Steel and weld share an interface with normal $\vec{n}$. The stress tensors are $\boldsymbol{\sigma}_s = \alpha\,200\,\vec{e}_z\vec{e}_z + \beta\,75(\vec{e}_\theta\vec{e}_z + \vec{e}_z\vec{e}_\theta)$ and $\boldsymbol{\sigma}_w = 200\,\vec{e}_z\vec{e}_z + 75(\vec{e}_\theta\vec{e}_z + \vec{e}_z\vec{e}_\theta)$. For traction continuity at any weld angle, what are $\alpha$ and $\beta$?

(A) $\alpha = 0$, $\beta = 1$
(B) $\alpha = 1$, $\beta = 0$
(C) $\alpha = 1$, $\beta = -1$
(D) $\alpha = -1$, $\beta = 1$
(E) $\alpha = 1$, $\beta = 1$

**Correct:** (E)

**Explanation:** Traction continuity requires $\boldsymbol{\sigma}_s \cdot \vec{n} = \boldsymbol{\sigma}_w \cdot \vec{n}$ for all $\vec{n}$. Use the dyad rule $(\vec{a}\vec{b})\cdot\vec{c} = \vec{a}(\vec{b}\cdot\vec{c})$ to compute each traction. Comparing the $\vec{e}_\theta$ components gives $\beta = 1$; comparing $\vec{e}_z$ components gives $\alpha = 1$. The stress is identical on both sides — equilibrium demands it.

---

# Flashcard 5: Normal Stress on an Inclined Plane

**Q:** The weld stress is $\boldsymbol{\sigma}_w = 200\,\vec{e}_z\vec{e}_z + 75(\vec{e}_\theta\vec{e}_z + \vec{e}_z\vec{e}_\theta)$ with weld normal $\vec{n} = -\sin\gamma\,\vec{e}_\theta + \cos\gamma\,\vec{e}_z$. What is the normal stress $\sigma_{nn}$ at $\gamma = \pi/4$?

(A) 25 MPa
(B) 50 MPa
(C) 75 MPa
(D) 100 MPa
(E) 200 MPa

**Correct:** (A)

**Explanation:** Use $\sigma_{nn} = \vec{n}\cdot\boldsymbol{\sigma}\cdot\vec{n}$. First compute $\boldsymbol{\sigma}\cdot\vec{n}$ using dyad rules, then dot with $\vec{n}$ again. At $\gamma = \pi/4$: $\sigma_{nn} = 200\cos^2\gamma - 150\sin\gamma\cos\gamma = 200(1/2) - 150(1/2) = 25$ MPa. The shear components significantly reduce the normal stress on this inclined plane compared to the 200 MPa along $\vec{e}_z$.

---

# Flashcard 6: Von Mises Criterion Check

**Q:** A weld has stress $\boldsymbol{\sigma}_w = 200\,\vec{e}_z\vec{e}_z + 75(\vec{e}_\theta\vec{e}_z + \vec{e}_z\vec{e}_\theta)$. The admissible stress is $\sigma_a = 250$ MPa. What is the von Mises stress and is the criterion exceeded?

(A) No, the von Mises stress is 11.5 MPa lower than $\sigma_a$
(B) No, the von Mises stress is 26.0 MPa lower than $\sigma_a$
(C) No, the von Mises stress is 33.5 MPa lower than $\sigma_a$
(D) Yes, the von Mises stress is 27.3 MPa higher than $\sigma_a$
(E) Yes, the von Mises stress is 45.6 MPa higher than $\sigma_a$

**Correct:** (A)

**Explanation:** First find principal stresses by eigenvalue analysis of the $\theta$-$z$ subblock. The $r$-direction is stress-free so $\sigma = 0$ is one principal stress. Solving $\lambda^2 - 200\lambda - 5625 = 0$ gives $\sigma_1 = 225$, $\sigma_2 = 0$, $\sigma_3 = -25$ MPa. Then $\sigma_{VM} = \sqrt{\frac{1}{2}(225^2 + 250^2 + 25^2)} \approx 238.5$ MPa, which is 11.5 MPa below 250.

---

# Flashcard 7: Axisymmetric Problem Recognition

**Q:** A propeller blade rotates with constant angular velocity $\Omega$. Can this problem be solved as axisymmetric?

(A) Yes, because the problem involves rotation around an axis with constant speed
(B) Yes, because only centrifugal force acts on the blade
(C) Yes, because at high speed the structure approximates axisymmetry
(D) No, because the geometry is not axisymmetric
(E) No, because the blades are too thin

**Correct:** (D)

**Explanation:** Axisymmetry requires geometry, loading, AND boundary conditions to all be symmetric under rotation about the axis. A propeller blade is a rectangular slab — rotate it and the shape changes. Compare to a rotating disc or thick cylinder, which look identical at every angle. The loading (centrifugal) is symmetric, but geometry breaks axisymmetry.

---

# Flashcard 8: Uniaxial Stress Material Constant

**Q:** For a uniaxial stress state $\boldsymbol{\sigma} = \sigma_{ZZ}\,\vec{e}_Z\vec{e}_Z$, which constant relates $\sigma_{ZZ}$ to $\varepsilon_{ZZ}$?

(A) $A = K$, the bulk modulus
(B) $A = G$, the shear modulus
(C) $A = \lambda$, the Lamé constant
(D) $A = E$, the Young's modulus
(E) $A = \lambda + 2G$

**Correct:** (D)

**Explanation:** In uniaxial stress, only one stress is nonzero. From the compliance matrix: $\varepsilon_{ZZ} = \sigma_{ZZ}/E$, so $\sigma_{ZZ} = E\varepsilon_{ZZ}$. Option (E) is the classic trap — $\lambda + 2G$ applies to uniaxial STRAIN (one strain nonzero, others zero). Always check: is the problem giving you one nonzero stress or one nonzero strain?

---

# Flashcard 9: Stress from Equilibrium Equation

**Q:** A blade has body force $\rho\vec{q} = \rho\Omega^2(R+Z)\vec{e}_Z$ and stress $\boldsymbol{\sigma} = \sigma_{ZZ}(Z)\vec{e}_Z\vec{e}_Z$. What expression follows from the equilibrium equation?

(A) $\sigma_{ZZ} = -\rho\Omega^2(R+Z) + C$
(B) $\sigma_{ZZ} = -\rho\Omega^2 RZ + C$
(C) $\sigma_{ZZ} = -\rho\Omega^2 \frac{1}{2}Z^2 + C$
(D) $\sigma_{ZZ} = -\rho\Omega^2 \frac{1}{2}RZ^2 + C$
(E) $\sigma_{ZZ} = -\rho\Omega^2\left(RZ + \frac{1}{2}Z^2\right) + C$

**Correct:** (E)

**Explanation:** Equilibrium gives $\frac{\partial\sigma_{ZZ}}{\partial Z} + \rho\Omega^2(R+Z) = 0$. Rearrange: $\frac{\partial\sigma_{ZZ}}{\partial Z} = -\rho\Omega^2(R+Z)$. Integrate: $\int(R+Z)\,dZ = RZ + \frac{1}{2}Z^2$. Option (A) forgot to integrate (it's the derivative, not the function). Options (B)-(D) integrated only part of the expression.

---

# Flashcard 10: Boundary Conditions on Free Surfaces

**Q:** A propeller blade is fixed at Z = 0 with displacement $\vec{u}|_{(Z=0)} = \vec{U}$. What BCs hold at the tip $Z = L$ and sides $Y = \pm W/2$?

(A) $\vec{t}|_{(Z=L)} = \vec{0}$ and $\vec{u}|_{(Y=\pm W/2)} = \vec{U}(1+\Omega Z)$
(B) $\vec{t}|_{(Z=L)} = \vec{0}$ and $\vec{t}|_{(Y=\pm W/2)} = \vec{0}$
(C) $\vec{u}|_{(Z=L)} = \vec{U}\Omega L$ and $\vec{t}|_{(Y=\pm W/2)} = \vec{0}$
(D) $\vec{u}|_{(Z=L)} = \vec{U}\Omega L$ and $\vec{u}|_{(Y=\pm W/2)} = \vec{U}(1+\Omega Z)$
(E) $\vec{u}|_{(Z=L)} = \vec{U}L$ and $\vec{t}|_{(Y=\pm W/2)} = \vec{0}$

**Correct:** (B)

**Explanation:** All three remaining edges are free surfaces — nothing is attached, nothing is pushing. Free surface = zero traction. The tip and sides are exposed to air, which exerts no force. Displacement BCs only appear where something physically constrains the material (like the rotor attachment at Z = 0).

---

# Flashcard 11: Tresca Criterion with Safety Factor

**Q:** A blade has $\sigma_{ZZ}(Z=0) = \rho\Omega^2\alpha$ with $\alpha = 0.0525$ m², $\rho = 2700$ kg/m³, $\sigma_Y = 276$ MPa, safety factor $\gamma = 2.0$. What is $\Omega_{max}$ by Tresca?

(A) 806 rad/s
(B) 987 rad/s
(C) 1139 rad/s
(D) 1395 rad/s
(E) 1709 rad/s

**Correct:** (B)

**Explanation:** Uniaxial stress → principal stresses are $\sigma_{ZZ}$, 0, 0. Tresca: $\sigma_1 - \sigma_3 \leq \sigma_Y/\gamma = 138$ MPa. Set $\rho\Omega^2\alpha = 138 \times 10^6$ Pa. Solve: $\Omega^2 = 138\times10^6/(2700\times0.0525) = 973545$, so $\Omega \approx 987$ rad/s. Don't forget to divide $\sigma_Y$ by the safety factor BEFORE solving for $\Omega$.

---

# Flashcard 12: Divergence Product Rule for Dyads

**Q:** For arbitrary differentiable vector fields $\vec{\phi}$ and $\vec{\psi}$, which product rule holds for $\vec{\nabla}\cdot(\vec{\phi}\vec{\psi})$?

(A) $\vec{\nabla}\cdot(\vec{\phi}\vec{\psi}) = \vec{\nabla}(\vec{\phi}\cdot\vec{\psi})$
(B) $\vec{\nabla}\cdot(\vec{\phi}\vec{\psi}) = \vec{\nabla}\vec{\phi}\cdot\vec{\psi} + \vec{\phi}\cdot\vec{\nabla}\vec{\psi}$
(C) $\vec{\nabla}\cdot(\vec{\phi}\vec{\psi}) = \vec{\nabla}\vec{\phi}\cdot\vec{\psi} + \vec{\phi}\cdot(\vec{\nabla}\vec{\psi})^T$
(D) $\vec{\nabla}\cdot(\vec{\phi}\vec{\psi}) = \text{tr}(\vec{\nabla}\vec{\phi})\vec{\psi} + \vec{\phi}\cdot\vec{\nabla}\vec{\psi}$
(E) $\vec{\nabla}\cdot(\vec{\phi}\vec{\psi}) = \det(\vec{\nabla}\vec{\phi})\vec{\psi} + \vec{\phi}\cdot\vec{\nabla}\vec{\psi}$

**Correct:** (D)

**Explanation:** In index notation: $\frac{\partial}{\partial x_i}(\phi_i\psi_j) = \frac{\partial\phi_i}{\partial x_i}\psi_j + \phi_i\frac{\partial\psi_j}{\partial x_i}$. The first term is $\text{tr}(\vec{\nabla}\vec{\phi})\vec{\psi}$ because $\frac{\partial\phi_i}{\partial x_i}$ sums diagonal entries = trace. The second term is $\vec{\phi}\cdot\vec{\nabla}\vec{\psi}$. Option (E) is wrong because det is nonlinear and can't appear in a product rule.

---

# Flashcard 13: Shear Stress from Force Equilibrium

**Q:** A mounting beam (width $w$, thickness $d$) carries a horizontal thrust force $F$. The stress tensor is $\boldsymbol{\sigma} = \tau(\vec{e}_x\vec{e}_z + \vec{e}_z\vec{e}_x) + \sigma_{zz}(x)\vec{e}_z\vec{e}_z$. What is $\tau$?

(A) $\tau = \frac{F}{wd}$
(B) $\tau = \frac{F}{wh}$
(C) $\tau = \frac{F}{wh} + \sigma_{zz}$
(D) $\tau = \frac{F}{wh} + \sigma_{zz}\frac{h}{d}$
(E) $\tau = \frac{F}{wh} + \sigma_{zz}\frac{h}{w}$

**Correct:** (A)

**Explanation:** Force equilibrium in the x-direction: the x-component of traction on the cross-section (normal $\vec{e}_z$) is $\tau$. Integrate over the area $w \times d$: $\tau\cdot w\cdot d = F$. The $\sigma_{zz}$ component acts in the z-direction and doesn't contribute to horizontal equilibrium. Options (B)-(E) use the wrong area or add irrelevant stress terms.

---

# Flashcard 14: Moment Equilibrium for σ_A

**Q:** Using rotational equilibrium for the mounting beam with thrust $F$ at height $H$, what is $\sigma_A$ in $\sigma_{zz}(x) = \sigma_A(2x/w - 1)$?

(A) $\sigma_A = \frac{3F}{dw}$
(B) $\sigma_A = \frac{3FH}{dwh}$
(C) $\sigma_A = \frac{3FH}{dw^2}$
(D) $\sigma_A = \frac{6FH}{dwh}$
(E) $\sigma_A = \frac{6FH}{dw^2}$

**Correct:** (E)

**Explanation:** The moment about the base from force $F$ is $F\cdot H$. The moment from the normal stress distribution $\sigma_{zz}(x) = \sigma_A(2x/w - 1)$ integrated over the cross-section must balance it. The linear distribution integrates to give a factor involving $w^2$ and $d$. The factor 6 comes from the integral $\int_0^w x(2x/w - 1)\,dx = w^2/6$.

---

# Flashcard 15: Strain Tensor from Hooke's Law

**Q:** At point C with $\sigma_{zz} = 7$ MPa, $\tau_{xz} = 3.5$ MPa, all other stresses zero, $E = 70$ GPa, $\nu = 0.3$. What is $\varepsilon_{zz}$?

(A) $0.3 \times 10^{-4}$
(B) $0.65 \times 10^{-4}$
(C) $1.0 \times 10^{-4}$
(D) $1.5 \times 10^{-4}$
(E) $2.0 \times 10^{-4}$

**Correct:** (C)

**Explanation:** From the compliance matrix: $\varepsilon_{zz} = \frac{1}{E}\sigma_{zz} = \frac{7}{70000} = 1.0 \times 10^{-4}$. Since it's uniaxial stress (only $\sigma_{zz}$ and $\tau_{xz}$), the normal strains come from $\sigma_{zz}$ alone. The lateral strains are $\varepsilon_{xx} = \varepsilon_{yy} = -\nu\varepsilon_{zz} = -0.3 \times 10^{-4}$. The shear strain $\varepsilon_{xz} = \tau_{xz}/(2G) = 3.5/(2\times26923) = 0.65\times10^{-4}$.

---

# Flashcard 16: Displacement from Shear Strain

**Q:** A beam deforms in pure shear with $\gamma_{xz} = 1.6 \times 10^{-4}$. Point B is at height $h = 0.6$ m. What is the displacement $\delta_B$?

(A) 0.096 mm
(B) 0.075 mm
(C) 0.058 mm
(D) 0.024 mm
(E) 0.013 mm

**Correct:** (A)

**Explanation:** For homogeneous pure shear, the horizontal displacement increases linearly with height: $\delta = \gamma_{xz} \times h = 1.6 \times 10^{-4} \times 0.6 = 9.6 \times 10^{-5}$ m $= 0.096$ mm. This is like a deck of cards being pushed sideways — each layer slides proportionally to its height. Don't confuse engineering shear $\gamma$ with tensor shear $\varepsilon_{xz} = \gamma/2$.

---

# Flashcard 17: Effective Plastic Strain

**Q:** The plastic strain rate is $\dot{\boldsymbol{\varepsilon}}_p = 10^{-4}(\frac{1}{3}(\vec{e}_x\vec{e}_x + \vec{e}_y\vec{e}_y) + \vec{e}_z\vec{e}_z + \frac{2}{3}(\vec{e}_x\vec{e}_z + \vec{e}_z\vec{e}_x))$ [1/s]. What is the effective plastic strain $\bar{\varepsilon}_p$ at $T = 300$ s?

(A) $3.1 \times 10^{-2}$
(B) $3.2 \times 10^{-2}$
(C) $3.6 \times 10^{-2}$
(D) $4.4 \times 10^{-2}$
(E) $5.3 \times 10^{-2}$

**Correct:** (C)

**Explanation:** First compute $\dot{\bar{\varepsilon}}_p = \sqrt{\frac{2}{3}\dot{\boldsymbol{\varepsilon}}_p:\dot{\boldsymbol{\varepsilon}}_p}$. The double contraction sums all squared components (with off-diagonal counted twice): $(1/3)^2 + (1/3)^2 + 1^2 + 2(2/3)^2 = 1/9 + 1/9 + 1 + 8/9 = 18/9 = 2$. Multiply by $10^{-8}$. Then $\dot{\bar{\varepsilon}}_p = \sqrt{2/3 \times 2} \times 10^{-4} = \sqrt{4/3} \times 10^{-4}$. At $T = 300$: $\bar{\varepsilon}_p = 300\sqrt{4/3}\times10^{-4} \approx 3.6\times10^{-2}$.

---

# Flashcard 18: Yield Stress with Linear Hardening

**Q:** A material has initial yield stress $\sigma_Y = 276$ MPa and linear hardening modulus $H = 50$ MPa. What is the current yield stress at effective plastic strain $\bar{\varepsilon}_p = 3 \times 10^{-2}$?

(A) 277.5 MPa
(B) 279.5 MPa
(C) 326.5 MPa
(D) 414.5 MPa
(E) 426.5 MPa

**Correct:** (A)

**Explanation:** Linear hardening: $\sigma_y^{\text{current}} = \sigma_Y + H\bar{\varepsilon}_p = 276 + 50 \times 0.03 = 276 + 1.5 = 277.5$ MPa. The hardening modulus has units of MPa, and $\bar{\varepsilon}_p$ is dimensionless, so the product is in MPa. Options (C)-(E) likely used $\bar{\varepsilon}_p$ in percent instead of its actual value. Always check: is $\bar{\varepsilon}_p$ given as 0.03 or as 3%? They're the same thing.

---

# Flashcard 19: Plane Strain vs Plane Stress — Hydrostatic Stress

**Q:** In a plane strain problem with $\sigma_{xx} = 50$ MPa, $\sigma_{yy} = 30$ MPa, $\nu = 0.3$, what is the hydrostatic stress $\sigma_h = \frac{1}{3}\text{tr}(\boldsymbol{\sigma})$?

(A) 26.7 MPa
(B) 34.7 MPa
(C) 40.0 MPa
(D) 50.0 MPa
(E) 80.0 MPa

**Correct:** (B)

**Explanation:** In plane strain, $\sigma_{zz} = \nu(\sigma_{xx} + \sigma_{yy}) = 0.3(80) = 24$ MPa. So $\sigma_h = (50 + 30 + 24)/3 = 104/3 \approx 34.7$ MPa. The trap: if you forget $\sigma_{zz}$ and compute $(50+30)/3 = 26.7$ you get option (A) — that's wrong in plane strain. Option (A) would be correct in plane stress where $\sigma_{zz} = 0$.

---

# Flashcard 20: Principal Stresses from 2D Stress State

**Q:** A stress state has $\sigma_{xx} = 0$, $\sigma_{zz} = 100$ MPa, $\tau_{xz} = 50$ MPa. What are the principal stresses?

(A) $\sigma_1 = 120.7$, $\sigma_3 = -20.7$ MPa
(B) $\sigma_1 = 100$, $\sigma_3 = -50$ MPa
(C) $\sigma_1 = 150$, $\sigma_3 = -50$ MPa
(D) $\sigma_1 = 125$, $\sigma_3 = -25$ MPa
(E) $\sigma_1 = 130$, $\sigma_3 = -30$ MPa

**Correct:** (A)

**Explanation:** Eigenvalues of $\begin{bmatrix} 0 & 50 \\ 50 & 100\end{bmatrix}$: $\lambda^2 - 100\lambda - 2500 = 0$. Use quadratic formula: $\lambda = (100 \pm \sqrt{10000 + 10000})/2 = (100 \pm 141.4)/2$. So $\sigma_1 = 120.7$, $\sigma_3 = -20.7$ MPa. The negative principal stress indicates compression in one direction, which is common when shear is combined with uniaxial tension.

---

# Flashcard 21: Tresca vs Von Mises — Which Is More Conservative?

**Q:** For a general multiaxial stress state, which statement about Tresca and von Mises yield criteria is true?

(A) Tresca always predicts yielding at a lower stress than von Mises
(B) Von Mises always predicts yielding at a lower stress than Tresca
(C) They always predict the same yield point
(D) Which is more conservative depends on the stress state
(E) They can only be compared for uniaxial stress

**Correct:** (A)

**Explanation:** The Tresca yield surface is a hexagon inscribed inside the von Mises ellipse in principal stress space. This means Tresca is reached first (or simultaneously) — it's always more conservative or equal. They coincide for uniaxial stress and pure shear but differ for other states. In the exam, if Rankine allows a certain force, von Mises might allow more because it accounts for the combined effect of all stress differences.

---

# Flashcard 22: Thick-Walled Cylinder — Von Mises Design Formula

**Q:** A thick-walled cylinder has inner radius $a = 50$ mm, outer radius $b = 100$ mm, internal pressure $p_i = 80$ MPa. What is the von Mises equivalent stress (using the formula sheet)?

(A) 92.4 MPa
(B) 110.8 MPa
(C) 123.4 MPa
(D) 147.6 MPa
(E) 184.8 MPa

**Correct:** (B)

**Explanation:** From the formula sheet: $\sigma_{VM} = \frac{\sqrt{3}|p_i - p_e|b^2}{b^2 - a^2}$. With $p_e = 0$: $\sigma_{VM} = \frac{\sqrt{3}\times80\times100^2}{100^2 - 50^2} = \frac{\sqrt{3}\times80\times10000}{7500} = \frac{1385640.6}{7500} \approx 110.8$ MPa. This is a direct formula-sheet application — know where to find it and what each variable means.

---

# Flashcard 23: Rotating Solid Disc — Maximum Stress

**Q:** A solid disc (no hole) has radius $b = 0.3$ m, $\rho = 7800$ kg/m³, $\nu = 0.3$, $\omega = 500$ rad/s. Using the formula sheet, what is the maximum stress?

(A) 23.3 MPa
(B) 47.7 MPa
(C) 72.1 MPa
(D) 95.3 MPa
(E) 144.2 MPa

**Correct:** (C)

**Explanation:** From the formula sheet: $\sigma_{max} = \frac{1}{8}(3+\nu)\rho\omega^2 b^2 = \frac{1}{8}(3.3)(7800)(250000)(0.09) = \frac{1}{8}(3.3)(175500000) \approx 72.1$ MPa. For a solid disc the maximum stress occurs at the center. If there were a central hole, the formula changes and the stress increases — always check if the disc is solid or has a hole.

---

# Flashcard 24: Plate with Hole — Stress Concentration

**Q:** A thin plate with a small central hole of radius $a$ is loaded by uniaxial tension $\sigma$ in the x-direction. What is the maximum stress at the hole boundary?

(A) $\sigma$
(B) $2\sigma$
(C) $3\sigma$
(D) $4\sigma$
(E) Depends on the hole radius $a$

**Correct:** (C)

**Explanation:** From the formula sheet, $\sigma_{\theta\theta}$ at $r = a$ and $\theta = \pi/2$ (top/bottom of hole): $\sigma_{\theta\theta} = \frac{\sigma}{2}(1 + a^2/a^2) - \frac{\sigma}{2}(1 + 3a^4/a^4)\cos(\pi) = \frac{\sigma}{2}(2) - \frac{\sigma}{2}(-4) = \sigma + 2\sigma = 3\sigma$. The stress concentration factor of 3 is a classic result. Option (E) is wrong — the factor is always 3 regardless of hole size (for a small hole in a large plate).

---

# Flashcard 25: Dyad Dot Product Rule

**Q:** What does the dyad operation $(\vec{e}_\theta\vec{e}_z)\cdot\vec{e}_z$ evaluate to?

(A) $\vec{e}_\theta\vec{e}_z$
(B) $\vec{e}_z$
(C) $\vec{e}_\theta$
(D) $1$
(E) $0$

**Correct:** (C)

**Explanation:** The rule is $(\vec{a}\vec{b})\cdot\vec{c} = \vec{a}(\vec{b}\cdot\vec{c})$. Here: $\vec{b}\cdot\vec{c} = \vec{e}_z\cdot\vec{e}_z = 1$. So the result is $\vec{e}_\theta \times 1 = \vec{e}_\theta$. This is the fundamental operation for computing tractions $\vec{t} = \boldsymbol{\sigma}\cdot\vec{n}$. If $\vec{b}$ and $\vec{c}$ are perpendicular (e.g. $\vec{e}_\theta\cdot\vec{e}_r = 0$), the whole term vanishes.

---

# Flashcard 26: Cylindrical Basis Vector Derivatives

**Q:** In cylindrical coordinates, what is $\frac{\partial\vec{e}_\theta}{\partial\theta}$?

(A) $\vec{e}_r$
(B) $-\vec{e}_r$
(C) $\vec{e}_\theta$
(D) $-\vec{e}_\theta$
(E) $\vec{e}_z$

**Correct:** (B)

**Explanation:** The cylindrical basis vectors $\vec{e}_r$ and $\vec{e}_\theta$ rotate as $\theta$ changes. The derivatives are: $\frac{\partial\vec{e}_r}{\partial\theta} = \vec{e}_\theta$ and $\frac{\partial\vec{e}_\theta}{\partial\theta} = -\vec{e}_r$. These are NOT on the formula sheet — you must memorize them. Forgetting these when computing the gradient in cylindrical coordinates is a very common exam error. $\vec{e}_z$ never changes with $\theta$.

---

# Flashcard 27: Identity Tensor in Any Basis

**Q:** What is the identity tensor $\mathbf{I}$ written in dyadic form in the cylindrical basis $\{\vec{e}_r, \vec{e}_\theta, \vec{e}_z\}$?

(A) $\mathbf{I} = \vec{e}_r\vec{e}_\theta + \vec{e}_\theta\vec{e}_z + \vec{e}_z\vec{e}_r$
(B) $\mathbf{I} = \vec{e}_r\vec{e}_r + \vec{e}_\theta\vec{e}_\theta + \vec{e}_z\vec{e}_z$
(C) $\mathbf{I} = \vec{e}_r\vec{e}_r + \vec{e}_\theta\vec{e}_\theta$
(D) $\mathbf{I} = 3(\vec{e}_r\vec{e}_r + \vec{e}_\theta\vec{e}_\theta + \vec{e}_z\vec{e}_z)$
(E) It depends on the specific coordinate values

**Correct:** (B)

**Explanation:** In any orthonormal basis, $\mathbf{I}$ is always the sum of each basis vector dyaded with itself: $\mathbf{I} = \vec{e}_i\vec{e}_i$ (summed). This corresponds to the identity matrix with 1s on the diagonal and 0s elsewhere. You need this whenever you compute $\mathbf{F} - \mathbf{I}$ to extract the displacement gradient from the deformation gradient.

---

# Flashcard 28: Rankine vs Von Mises Admissible Force

**Q:** A structure under load has maximum principal stress $\sigma_1 > 0$ and $\sigma_3 < 0$ (i.e. both tension and compression present). With the same admissible stress $\sigma_a$, which criterion allows a higher load?

(A) Rankine always allows higher load
(B) Von Mises always allows higher load
(C) Von Mises allows higher load when both tension and compression are present
(D) They always give the same result
(E) Cannot be determined without specific stress values

**Correct:** (C)

**Explanation:** Rankine checks $\max|\sigma_i| \leq \sigma_a$ — it's triggered by whichever principal stress has the largest absolute value. Von Mises checks $\sqrt{\frac{1}{2}[(\sigma_1-\sigma_2)^2 + ...]} \leq \sigma_a$ — it considers differences between principal stresses, not absolute values. When tension and compression coexist, Rankine may be limited by the largest one, while von Mises sees the combination more favorably. This is why the exam answer for Q5 was "von Mises predicts a higher admissible force."
